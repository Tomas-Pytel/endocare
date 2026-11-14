using System.Globalization;
using System.Text.Json;
using Ardalis.Result;
using backend.Data;
using backend.Dtos;
using backend.Extensions;
using backend.Models;
using backend.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace backend.Services
{
    public class ClinicalDocumentService : IClinicalDocumentService
    {
        private static readonly JsonSerializerOptions JsonOptions = new()
        {
            PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower
        };

        private readonly AppDbContext _context;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public ClinicalDocumentService(AppDbContext context, IHttpContextAccessor httpContextAccessor)
        {
            _context = context;
            _httpContextAccessor = httpContextAccessor;
        }

        public async Task<Result<IReadOnlyList<ClinicalDocumentResponse>>> GetClinicalDocumentsAsync(
            long? encounterId,
            long? patientId,
            long? authorId,
            CancellationToken cancellationToken)
        {
            if (!encounterId.HasValue && !patientId.HasValue && !authorId.HasValue)
            {
                return Invalid<IReadOnlyList<ClinicalDocumentResponse>>(
                    "encounter_id",
                    "At least one filter (encounter_id, patient_id, author_id) is required.");
            }

            long? encounterPatientId = null;
            if (encounterId.HasValue)
            {
                encounterPatientId = await _context.Encounters
                    .AsNoTracking()
                    .Where(candidate => candidate.Id == encounterId.Value)
                    .Select(candidate => (long?)candidate.PatientId)
                    .FirstOrDefaultAsync(cancellationToken);
                if (!encounterPatientId.HasValue)
                {
                    return Result<IReadOnlyList<ClinicalDocumentResponse>>.NotFound();
                }
            }

            if (patientId.HasValue)
            {
                bool patientExists = await _context.Patients
                    .AnyAsync(patient => patient.Id == patientId.Value, cancellationToken);
                if (!patientExists)
                {
                    return Result<IReadOnlyList<ClinicalDocumentResponse>>.NotFound();
                }
            }

            IQueryable<ClinicalDocument> documentsQuery = _context.ClinicalDocuments
                .AsNoTracking()
                .Include(document => document.Author)
                .Include(document => document.Patient);
            if (encounterId.HasValue)
            {
                documentsQuery = documentsQuery.Where(document => document.EncounterId == encounterId.Value);
            }

            if (patientId.HasValue)
            {
                documentsQuery = documentsQuery.Where(document => document.PatientId == patientId.Value);
            }

            if (authorId.HasValue)
            {
                documentsQuery = documentsQuery.Where(document => document.AuthorId == authorId.Value);
            }

            if (IsNurse())
            {
                documentsQuery = documentsQuery.Where(document => document.Status == ClinicalDocumentStatus.Final);
            }

            List<ClinicalDocument> documents = await documentsQuery
                .OrderByDescending(document => document.CreatedAt)
                .ThenByDescending(document => document.Id)
                .ToListAsync(cancellationToken);
            ClinicalDocumentResponse[] items = await ToResponsesAsync(documents, cancellationToken);

            AddAuditLog(
                AuditAction.Read,
                "clinical_document",
                patientId: patientId ?? encounterPatientId);
            await _context.SaveChangesAsync(cancellationToken);

            return Result<IReadOnlyList<ClinicalDocumentResponse>>.Success(items);
        }

        public async Task<Result<ClinicalDocumentListResponse>> GetMyClinicalDocumentsAsync(
            string? search,
            int? page,
            int? pageSize,
            CancellationToken cancellationToken)
        {
            int currentPage = page ?? 1;
            if (currentPage < 1)
            {
                return Invalid<ClinicalDocumentListResponse>(
                    "page",
                    "Page must be greater than or equal to 1.");
            }

            int currentPageSize = pageSize ?? 10;
            if (currentPageSize is < 1 or > 50)
            {
                return Invalid<ClinicalDocumentListResponse>(
                    "page_size",
                    "Page size must be between 1 and 50.");
            }

            long authorId = GetUserId();
            IQueryable<ClinicalDocument> documentsQuery = _context.ClinicalDocuments
                .AsNoTracking()
                .Include(document => document.Author)
                .Include(document => document.Patient)
                .Where(document => document.AuthorId == authorId);

            string? normalizedSearch = search?.Trim();
            if (!string.IsNullOrEmpty(normalizedSearch))
            {
                string lowered = normalizedSearch.ToLower();
                documentsQuery = documentsQuery.Where(document =>
                    (document.Patient!.FamilyName + " " + document.Patient.GivenName).ToLower().Contains(lowered)
                    || document.Patient.GivenName.ToLower().Contains(lowered));
            }

            int totalCount = await documentsQuery.CountAsync(cancellationToken);
            int skip = (int)Math.Min((long)(currentPage - 1) * currentPageSize, int.MaxValue);
            List<ClinicalDocument> documents = await documentsQuery
                .OrderByDescending(document => document.CreatedAt)
                .ThenByDescending(document => document.Id)
                .Skip(skip)
                .Take(currentPageSize)
                .ToListAsync(cancellationToken);
            ClinicalDocumentResponse[] items = await ToResponsesAsync(documents, cancellationToken);

            AddAuditLog(AuditAction.Read, "clinical_document");
            await _context.SaveChangesAsync(cancellationToken);

            return Result<ClinicalDocumentListResponse>.Success(
                new ClinicalDocumentListResponse(items, totalCount));
        }

        public async Task<Result<ClinicalDocumentResponse>> CreateAmendmentAsync(
            long documentId,
            CreateAmendmentRequest request,
            CancellationToken cancellationToken)
        {
            string? note = TrimToNull(request.Note);
            if (note is null)
            {
                return Invalid<ClinicalDocumentResponse>("note", "A note is required.");
            }

            await using var transaction =
                await _context.Database.BeginTransactionAsync(cancellationToken);

            ClinicalDocument? originalDocument = await _context.ClinicalDocuments
                .FirstOrDefaultAsync(document => document.Id == documentId, cancellationToken);
            if (originalDocument is null)
            {
                return Result<ClinicalDocumentResponse>.NotFound();
            }

            Encounter? encounter = await _context.Encounters
                .FirstOrDefaultAsync(candidate => candidate.Id == originalDocument.EncounterId, cancellationToken);
            if (encounter is null || !IsEncounterDoctor(encounter))
            {
                AddAuditLog(
                    AuditAction.Create,
                    "clinical_document",
                    patientId: originalDocument.PatientId,
                    detail: new
                    {
                        operation = "amendment",
                        encounter_id = originalDocument.EncounterId,
                        previous_id = originalDocument.Id
                    },
                    outcome: AuditOutcome.Denied);
                await _context.SaveChangesAsync(cancellationToken);
                await transaction.CommitAsync(cancellationToken);

                return Result<ClinicalDocumentResponse>.Forbidden();
            }

            if (originalDocument.Status != ClinicalDocumentStatus.Final)
            {
                return Result<ClinicalDocumentResponse>.Conflict(
                    "Only final clinical documents can be amended.");
            }

            bool hasNewerVersion = await _context.ClinicalDocuments
                .AsNoTracking()
                .AnyAsync(
                    document => document.Id != originalDocument.Id
                        && document.PreviousId == originalDocument.Id,
                    cancellationToken);
            if (hasNewerVersion)
            {
                return Result<ClinicalDocumentResponse>.Conflict(
                    "Only the latest version of a clinical document can be amended.");
            }

            StoredClinicalDocument storedDocument =
                JsonSerializer.Deserialize<StoredClinicalDocument>(originalDocument.Content, JsonOptions)
                ?? throw new InvalidOperationException("The clinical document content is invalid.");

            DateTimeOffset signedAt = DateTimeOffset.UtcNow;
            TimeZoneInfo timeZone = TimeZoneInfo.FindSystemTimeZoneById("Europe/Bratislava");
            string date = TimeZoneInfo.ConvertTime(signedAt, timeZone)
                .ToString("dd.MM.yyyy", CultureInfo.InvariantCulture);
            string amendment = $"[DODATOK {date}]: {note}";
            storedDocument.Evaluation = storedDocument.Evaluation is null
                ? amendment
                : $"{storedDocument.Evaluation}\n\n{amendment}";

            var amendedDocument = new ClinicalDocument
            {
                PatientId = originalDocument.PatientId,
                EncounterId = originalDocument.EncounterId,
                AuthorId = GetUserId(),
                PreviousId = originalDocument.Id,
                Version = originalDocument.Version + 1,
                Status = ClinicalDocumentStatus.Final,
                SignedAt = signedAt,
                Content = JsonSerializer.Serialize(storedDocument, JsonOptions)
            };
            _context.ClinicalDocuments.Add(amendedDocument);
            await _context.SaveChangesAsync(cancellationToken);

            AddAuditLog(
                AuditAction.Create,
                "clinical_document",
                amendedDocument.Id,
                amendedDocument.PatientId,
                new
                {
                    encounter_id = amendedDocument.EncounterId,
                    previous_id = originalDocument.Id,
                    version = amendedDocument.Version
                });
            await _context.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);

            var codeLists = await GetResponseCodeListsAsync(
                new[] { amendedDocument },
                cancellationToken);
            return Result<ClinicalDocumentResponse>.Created(
                ToResponse(
                    amendedDocument,
                    await GetUserFullNameAsync(amendedDocument.AuthorId, cancellationToken),
                    await GetPatientSummaryAsync(amendedDocument.PatientId, cancellationToken),
                    codeLists.StoredDocuments[0],
                    codeLists.Icd10ById,
                    codeLists.DrugsById));
        }

        public async Task<Result<ClinicalDocumentResponse>> SaveDraftAsync(
            long encounterId,
            SaveClinicalDocumentRequest request,
            CancellationToken cancellationToken)
        {
            await using var transaction =
                await _context.Database.BeginTransactionAsync(cancellationToken);

            Encounter? encounter = await _context.Encounters
                .FirstOrDefaultAsync(candidate => candidate.Id == encounterId, cancellationToken);
            if (encounter is null)
            {
                return Result<ClinicalDocumentResponse>.NotFound();
            }

            if (!IsEncounterDoctor(encounter))
            {
                AddAuditLog(
                    AuditAction.Update,
                    "clinical_document",
                    patientId: encounter.PatientId,
                    detail: new { operation = "save_draft", encounter_id = encounter.Id },
                    outcome: AuditOutcome.Denied);
                await _context.SaveChangesAsync(cancellationToken);
                await transaction.CommitAsync(cancellationToken);

                return Result<ClinicalDocumentResponse>.Forbidden();
            }

            Result<ClinicalDocumentResponse>? stateError =
                await ValidateEncounterStateAsync(encounter, cancellationToken);
            if (stateError is not null)
            {
                return stateError;
            }

            (string Identifier, string ErrorMessage)? validationError =
                await ValidateRequestAsync(request, encounter.PatientId, cancellationToken);
            if (validationError is not null)
            {
                return Invalid<ClinicalDocumentResponse>(
                    validationError.Value.Identifier,
                    validationError.Value.ErrorMessage);
            }

            long authorId = GetUserId();
            ClinicalDocument? document = await _context.ClinicalDocuments
                .FirstOrDefaultAsync(
                    candidate => candidate.EncounterId == encounter.Id
                        && candidate.Status == ClinicalDocumentStatus.Draft,
                    cancellationToken);
            bool isNewDocument = document is null;
            if (document is null)
            {
                document = new ClinicalDocument
                {
                    PatientId = encounter.PatientId,
                    EncounterId = encounter.Id,
                    AuthorId = authorId,
                    Status = ClinicalDocumentStatus.Draft,
                    Version = 1
                };
                _context.ClinicalDocuments.Add(document);
            }

            document.Content = SerializeContent(request);
            document.AuthorId = authorId;
            await _context.SaveChangesAsync(cancellationToken);

            AddAuditLog(
                isNewDocument ? AuditAction.Create : AuditAction.Update,
                "clinical_document",
                document.Id,
                encounter.PatientId,
                new { encounter_id = encounter.Id, status = document.Status });
            await _context.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);

            var codeLists = await GetResponseCodeListsAsync(new[] { document }, cancellationToken);
            return Result<ClinicalDocumentResponse>.Success(
                ToResponse(
                    document,
                    await GetUserFullNameAsync(document.AuthorId, cancellationToken),
                    await GetPatientSummaryAsync(document.PatientId, cancellationToken),
                    codeLists.StoredDocuments[0],
                    codeLists.Icd10ById,
                    codeLists.DrugsById));
        }

        public async Task<Result<ClinicalDocumentResponse>> FinishEncounterAsync(
            long encounterId,
            SaveClinicalDocumentRequest request,
            CancellationToken cancellationToken)
        {
            await using var transaction =
                await _context.Database.BeginTransactionAsync(cancellationToken);

            Encounter? encounter = await _context.Encounters
                .FirstOrDefaultAsync(candidate => candidate.Id == encounterId, cancellationToken);
            if (encounter is null)
            {
                return Result<ClinicalDocumentResponse>.NotFound();
            }

            if (!IsEncounterDoctor(encounter))
            {
                AddAuditLog(
                    AuditAction.Update,
                    "clinical_document",
                    patientId: encounter.PatientId,
                    detail: new { operation = "finish", encounter_id = encounter.Id },
                    outcome: AuditOutcome.Denied);
                await _context.SaveChangesAsync(cancellationToken);
                await transaction.CommitAsync(cancellationToken);

                return Result<ClinicalDocumentResponse>.Forbidden();
            }

            Result<ClinicalDocumentResponse>? stateError =
                await ValidateEncounterStateAsync(encounter, cancellationToken);
            if (stateError is not null)
            {
                return stateError;
            }

            (string Identifier, string ErrorMessage)? validationError =
                await ValidateRequestAsync(request, encounter.PatientId, cancellationToken);
            if (validationError is not null)
            {
                return Invalid<ClinicalDocumentResponse>(
                    validationError.Value.Identifier,
                    validationError.Value.ErrorMessage);
            }

            long authorId = GetUserId();
            List<int> icd10Ids = request.Icd10Ids!;
            List<PrescriptionItemRequest> prescriptions = NormalizePrescriptions(request.Prescriptions!);

            List<Condition> activeConditions = await _context.Conditions
                .Where(condition => condition.PatientId == encounter.PatientId
                    && condition.ClinicalStatus == ConditionStatus.Active)
                .ToListAsync(cancellationToken);

            HashSet<int> selectedIcd10Ids = icd10Ids.ToHashSet();
            List<Condition> resolvedConditions = activeConditions
                .Where(condition => !selectedIcd10Ids.Contains(condition.Icd10Id))
                .ToList();
            foreach (Condition condition in resolvedConditions)
            {
                condition.ClinicalStatus = ConditionStatus.Resolved;
            }

            HashSet<int> activeIcd10Ids = activeConditions
                .Where(condition => selectedIcd10Ids.Contains(condition.Icd10Id))
                .Select(condition => condition.Icd10Id)
                .ToHashSet();
            List<Condition> newConditions = icd10Ids
                .Where(icd10Id => !activeIcd10Ids.Contains(icd10Id))
                .Select(icd10Id => new Condition
                {
                    PatientId = encounter.PatientId,
                    Icd10Id = icd10Id,
                    ClinicalStatus = ConditionStatus.Active,
                    OnsetDate = DateOnly.FromDateTime(DateTime.UtcNow),
                    RecordedById = authorId
                })
                .ToList();
            _context.Conditions.AddRange(newConditions);
            await _context.SaveChangesAsync(cancellationToken);

            List<Condition> selectedConditions = activeConditions
                .Where(condition => selectedIcd10Ids.Contains(condition.Icd10Id))
                .Concat(newConditions)
                .ToList();
            long[] conditionIds = selectedConditions
                .Select(condition => condition.Id)
                .OrderBy(id => id)
                .ToArray();

            HashSet<long> existingConditionIds = await _context.EncounterDiagnoses
                .Where(diagnosis => diagnosis.EncounterId == encounter.Id
                    && conditionIds.Contains(diagnosis.ConditionId))
                .Select(diagnosis => diagnosis.ConditionId)
                .ToHashSetAsync(cancellationToken);
            List<EncounterDiagnosis> newDiagnoses = selectedConditions
                .Where(condition => !existingConditionIds.Contains(condition.Id))
                .Select(condition => new EncounterDiagnosis
                {
                    EncounterId = encounter.Id,
                    ConditionId = condition.Id
                })
                .ToList();
            _context.EncounterDiagnoses.AddRange(newDiagnoses);

            List<MedicationRequest> medicationRequests = prescriptions
                .Select(prescription => new MedicationRequest
                {
                    PatientId = encounter.PatientId,
                    EncounterId = encounter.Id,
                    PrescriberId = authorId,
                    DrugId = prescription.DrugId!.Value,
                    DosageText = prescription.DosageText!,
                    Packs = prescription.Packs!.Value,
                    IsChronic = prescription.IsChronic,
                    PreviousRequestId = prescription.PreviousRequestId,
                    Status = MedicationStatus.Active
                })
                .ToList();
            _context.MedicationRequests.AddRange(medicationRequests);

            ClinicalDocument? document = await _context.ClinicalDocuments
                .FirstOrDefaultAsync(
                    candidate => candidate.EncounterId == encounter.Id
                        && candidate.Status == ClinicalDocumentStatus.Draft,
                    cancellationToken);
            bool isNewDocument = document is null;
            if (document is null)
            {
                document = new ClinicalDocument
                {
                    PatientId = encounter.PatientId,
                    EncounterId = encounter.Id,
                    Version = 1
                };
                _context.ClinicalDocuments.Add(document);
            }

            document.Content = SerializeContent(request);
            document.AuthorId = authorId;
            document.Status = ClinicalDocumentStatus.Final;
            document.SignedAt = DateTimeOffset.UtcNow;

            encounter.Status = EncounterStatus.Finished;
            Appointment? appointment = null;
            if (encounter.AppointmentId.HasValue)
            {
                appointment = await _context.Appointments
                    .FirstOrDefaultAsync(
                        candidate => candidate.Id == encounter.AppointmentId.Value,
                        cancellationToken);
                if (appointment?.Status == AppointmentStatus.Arrived)
                {
                    appointment.Status = AppointmentStatus.Fulfilled;
                }
                else
                {
                    appointment = null;
                }
            }

            await _context.SaveChangesAsync(cancellationToken);

            AddAuditLog(
                isNewDocument ? AuditAction.Create : AuditAction.Update,
                "clinical_document",
                document.Id,
                encounter.PatientId,
                new
                {
                    encounter_id = encounter.Id,
                    status = ClinicalDocumentStatus.Final,
                    condition_ids = conditionIds,
                    resolved_condition_ids = resolvedConditions
                        .Select(condition => condition.Id)
                        .OrderBy(id => id)
                        .ToArray(),
                    medication_request_ids = medicationRequests
                        .Select(medicationRequest => medicationRequest.Id)
                        .ToArray()
                });
            AddAuditLog(
                AuditAction.Update,
                "encounter",
                encounter.Id,
                encounter.PatientId,
                new { status = encounter.Status });

            if (appointment is not null)
            {
                AddAuditLog(
                    AuditAction.Update,
                    "appointment",
                    appointment.Id,
                    appointment.PatientId,
                    new { status = appointment.Status });
            }

            await _context.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);

            var codeLists = await GetResponseCodeListsAsync(new[] { document }, cancellationToken);
            return Result<ClinicalDocumentResponse>.Success(
                ToResponse(
                    document,
                    await GetUserFullNameAsync(document.AuthorId, cancellationToken),
                    await GetPatientSummaryAsync(document.PatientId, cancellationToken),
                    codeLists.StoredDocuments[0],
                    codeLists.Icd10ById,
                    codeLists.DrugsById));
        }

        public async Task<Result<IReadOnlyList<ConditionResponse>>> GetPatientConditionsAsync(
            long patientId,
            CancellationToken cancellationToken)
        {
            bool patientExists = await _context.Patients
                .AnyAsync(patient => patient.Id == patientId, cancellationToken);
            if (!patientExists)
            {
                return Result<IReadOnlyList<ConditionResponse>>.NotFound();
            }

            List<Condition> conditions = await _context.Conditions
                .AsNoTracking()
                .Include(condition => condition.Icd10)
                .Where(condition => condition.PatientId == patientId)
                .OrderByDescending(condition => condition.RecordedAt)
                .ToListAsync(cancellationToken);

            AddAuditLog(AuditAction.Read, "condition", patientId: patientId);
            await _context.SaveChangesAsync(cancellationToken);

            return Result<IReadOnlyList<ConditionResponse>>.Success(
                conditions.Select(ToResponse).ToArray());
        }

        public async Task<Result<IReadOnlyList<MedicationRequestResponse>>> GetPatientMedicationRequestsAsync(
            long patientId,
            CancellationToken cancellationToken)
        {
            bool patientExists = await _context.Patients
                .AnyAsync(patient => patient.Id == patientId, cancellationToken);
            if (!patientExists)
            {
                return Result<IReadOnlyList<MedicationRequestResponse>>.NotFound();
            }

            List<MedicationRequest> medicationRequests = await _context.MedicationRequests
                .AsNoTracking()
                .Include(request => request.Drug)
                .Where(request => request.PatientId == patientId)
                .OrderByDescending(request => request.CreatedAt)
                .ToListAsync(cancellationToken);

            AddAuditLog(AuditAction.Read, "medication_request", patientId: patientId);
            await _context.SaveChangesAsync(cancellationToken);

            return Result<IReadOnlyList<MedicationRequestResponse>>.Success(
                medicationRequests.Select(ToResponse).ToArray());
        }

        private async Task<Result<ClinicalDocumentResponse>?> ValidateEncounterStateAsync(
            Encounter encounter,
            CancellationToken cancellationToken)
        {
            if (encounter.Status != EncounterStatus.InProgress)
            {
                return Result<ClinicalDocumentResponse>.Conflict(
                    "Only in-progress encounters can be saved or finished.");
            }

            bool hasFinalDocument = await _context.ClinicalDocuments
                .AnyAsync(document => document.EncounterId == encounter.Id
                    && document.Status == ClinicalDocumentStatus.Final,
                    cancellationToken);
            return hasFinalDocument
                ? Result<ClinicalDocumentResponse>.Conflict(
                    "The encounter already has a final clinical document.")
                : null;
        }

        private async Task<(string Identifier, string ErrorMessage)?> ValidateRequestAsync(
            SaveClinicalDocumentRequest request,
            long patientId,
            CancellationToken cancellationToken)
        {
            if (request.Content is null)
            {
                return ("content", "Clinical document content is required.");
            }

            if (request.Icd10Ids is null)
            {
                return ("icd10_ids", "ICD-10 IDs are required.");
            }

            if (request.Prescriptions is null)
            {
                return ("prescriptions", "Prescriptions are required.");
            }

            if (request.Icd10Ids.Distinct().Count() != request.Icd10Ids.Count)
            {
                return ("icd10_ids", "ICD-10 IDs must be unique.");
            }

            int[] existingIcd10Ids = await _context.Icd10Codes
                .Where(code => request.Icd10Ids.Contains(code.Id))
                .Select(code => code.Id)
                .ToArrayAsync(cancellationToken);
            if (existingIcd10Ids.Length != request.Icd10Ids.Count)
            {
                return ("icd10_ids", "One or more ICD-10 IDs do not exist.");
            }

            if (request.Prescriptions.Any(prescription => prescription is null))
            {
                return ("prescriptions", "Prescription items cannot be null.");
            }

            if (request.Prescriptions.Any(prescription => !prescription.DrugId.HasValue))
            {
                return ("prescriptions.drug_id", "A drug ID is required for every prescription.");
            }

            int[] drugIds = request.Prescriptions
                .Select(prescription => prescription.DrugId!.Value)
                .ToArray();
            if (drugIds.Distinct().Count() != drugIds.Length)
            {
                return ("prescriptions.drug_id", "Drug IDs must be unique.");
            }

            List<Drug> existingDrugs = await _context.Drugs
                .AsNoTracking()
                .Where(drug => drugIds.Contains(drug.Id))
                .ToListAsync(cancellationToken);
            if (existingDrugs.Count != drugIds.Length)
            {
                return ("prescriptions.drug_id", "One or more drugs do not exist.");
            }

            if (existingDrugs.Any(drug => !drug.IsActive))
            {
                return ("prescriptions.drug_id", "One or more drugs are not active.");
            }

            if (request.Prescriptions.Any(
                    prescription => string.IsNullOrWhiteSpace(TrimToNull(prescription.DosageText))))
            {
                return ("prescriptions.dosage_text", "Dosage text is required.");
            }

            long[] previousRequestIds = request.Prescriptions
                .Where(prescription => prescription.PreviousRequestId.HasValue)
                .Select(prescription => prescription.PreviousRequestId!.Value)
                .Distinct()
                .ToArray();
            if (previousRequestIds.Length > 0)
            {
                int matchingPreviousRequests = await _context.MedicationRequests
                    .CountAsync(previousRequest => previousRequestIds.Contains(previousRequest.Id)
                        && previousRequest.PatientId == patientId,
                        cancellationToken);
                if (matchingPreviousRequests != previousRequestIds.Length)
                {
                    return (
                        "prescriptions.previous_request_id",
                        "A previous request must exist and belong to the same patient.");
                }
            }

            return null;
        }

        private void AddAuditLog(
            string action,
            string resourceType,
            long? resourceId = null,
            long? patientId = null,
            object? detail = null,
            string outcome = AuditOutcome.Success)
        {
            var httpContext = _httpContextAccessor.HttpContext
                ?? throw new InvalidOperationException("An HTTP context is required to create an audit log.");

            _context.AddAuditLog(httpContext, action, resourceType, resourceId, patientId, detail, outcome: outcome);
        }

        private long GetUserId()
        {
            return _httpContextAccessor.HttpContext?.User.GetUserId()
                ?? throw new InvalidOperationException("An HTTP context is required to identify the user.");
        }

        private bool IsNurse()
        {
            return _httpContextAccessor.HttpContext?.User.IsInRole(RoleCode.Nurse)
                ?? throw new InvalidOperationException("An HTTP context is required to identify the user.");
        }

        private bool IsEncounterDoctor(Encounter encounter) => encounter.DoctorId == GetUserId();

        private static string SerializeContent(SaveClinicalDocumentRequest request)
        {
            ClinicalDocumentContentDto content = NormalizeContent(request.Content!);
            List<PrescriptionItemRequest> prescriptions = NormalizePrescriptions(request.Prescriptions!);
            var storedDocument = new StoredClinicalDocument
            {
                Anamnesis = content.Anamnesis,
                Objective = content.Objective,
                Evaluation = content.Evaluation,
                Recommendations = content.Recommendations,
                Usg = content.Usg,
                Icd10Ids = request.Icd10Ids!,
                Prescriptions = prescriptions
            };

            return JsonSerializer.Serialize(storedDocument, JsonOptions);
        }

        private static ClinicalDocumentContentDto NormalizeContent(ClinicalDocumentContentDto content)
        {
            UsgContentDto? usg = content.Usg is null
                ? null
                : content.Usg with { Findings = TrimToNull(content.Usg.Findings) };

            return content with
            {
                Anamnesis = TrimToNull(content.Anamnesis),
                Objective = TrimToNull(content.Objective),
                Evaluation = TrimToNull(content.Evaluation),
                Recommendations = TrimToNull(content.Recommendations),
                Usg = usg
            };
        }

        private static List<PrescriptionItemRequest> NormalizePrescriptions(
            IEnumerable<PrescriptionItemRequest> prescriptions)
        {
            return prescriptions
                .Select(prescription => prescription with
                {
                    DosageText = TrimToNull(prescription.DosageText)
                })
                .ToList();
        }

        private static string? TrimToNull(string? value)
        {
            return string.IsNullOrWhiteSpace(value) ? null : value.Trim();
        }

        private static Result<T> Invalid<T>(string identifier, string errorMessage)
        {
            return Result<T>.Invalid(new ValidationError(identifier, errorMessage));
        }

        private async Task<(
            IReadOnlyList<StoredClinicalDocument> StoredDocuments,
            Dictionary<int, Icd10Response> Icd10ById,
            Dictionary<int, DrugResponse> DrugsById)> GetResponseCodeListsAsync(
                IReadOnlyCollection<ClinicalDocument> documents,
                CancellationToken cancellationToken)
        {
            StoredClinicalDocument[] storedDocuments = documents
                .Select(document => DeserializeStoredDocument(document.Content))
                .ToArray();

            List<int> icd10Ids = [];
            List<int> drugIds = [];
            foreach (StoredClinicalDocument storedDocument in storedDocuments)
            {
                icd10Ids.AddRange(
                    storedDocument.Icd10Ids
                    ?? throw new InvalidOperationException("The clinical document ICD-10 list is missing."));

                List<PrescriptionItemRequest> prescriptions = storedDocument.Prescriptions
                    ?? throw new InvalidOperationException("The clinical document prescription list is missing.");
                foreach (PrescriptionItemRequest prescription in prescriptions)
                {
                    drugIds.Add(prescription.DrugId
                        ?? throw new InvalidOperationException("A clinical document prescription drug ID is missing."));
                }
            }

            int[] distinctIcd10Ids = icd10Ids.Distinct().ToArray();
            int[] distinctDrugIds = drugIds.Distinct().ToArray();
            List<Icd10> icd10Codes = await _context.Icd10Codes
                .AsNoTracking()
                .Where(code => distinctIcd10Ids.Contains(code.Id))
                .ToListAsync(cancellationToken);
            List<Drug> drugs = await _context.Drugs
                .AsNoTracking()
                .Where(drug => distinctDrugIds.Contains(drug.Id))
                .ToListAsync(cancellationToken);

            return (
                storedDocuments,
                icd10Codes.ToDictionary(code => code.Id, MapIcd10),
                drugs.ToDictionary(drug => drug.Id, MapDrug));
        }

        private async Task<ClinicalDocumentResponse[]> ToResponsesAsync(
            IReadOnlyList<ClinicalDocument> documents,
            CancellationToken cancellationToken)
        {
            var codeLists = await GetResponseCodeListsAsync(documents, cancellationToken);
            return documents.Select((document, index) => ToResponse(
                document,
                document.Author!.GivenName + " " + document.Author.FamilyName,
                new PatientSummaryResponse(
                    document.Patient!.GivenName,
                    document.Patient.FamilyName,
                    document.Patient.BirthNumber,
                    document.Patient.BirthDate),
                codeLists.StoredDocuments[index],
                codeLists.Icd10ById,
                codeLists.DrugsById)).ToArray();
        }

        private async Task<string> GetUserFullNameAsync(
            long userId,
            CancellationToken cancellationToken)
        {
            return await _context.Users
                .AsNoTracking()
                .Where(user => user.Id == userId)
                .Select(user => user.GivenName + " " + user.FamilyName)
                .SingleAsync(cancellationToken);
        }

        private async Task<PatientSummaryResponse> GetPatientSummaryAsync(
            long patientId,
            CancellationToken cancellationToken)
        {
            return await _context.Patients
                .AsNoTracking()
                .Where(patient => patient.Id == patientId)
                .Select(patient => new PatientSummaryResponse(
                    patient.GivenName,
                    patient.FamilyName,
                    patient.BirthNumber,
                    patient.BirthDate))
                .SingleAsync(cancellationToken);
        }

        private static ClinicalDocumentResponse ToResponse(
            ClinicalDocument document,
            string authorName,
            PatientSummaryResponse patient,
            StoredClinicalDocument storedDocument,
            IReadOnlyDictionary<int, Icd10Response> icd10ById,
            IReadOnlyDictionary<int, DrugResponse> drugsById)
        {
            ClinicalDocumentContentDto content = new(
                storedDocument.Anamnesis,
                storedDocument.Objective,
                storedDocument.Evaluation,
                storedDocument.Recommendations,
                storedDocument.Usg);

            return new ClinicalDocumentResponse(
                document.Id,
                document.PatientId,
                patient,
                document.EncounterId,
                document.AuthorId,
                authorName,
                document.PreviousId,
                document.Status,
                content,
                storedDocument.Icd10Ids!,
                storedDocument.Icd10Ids!.Select(id => icd10ById.TryGetValue(id, out Icd10Response? diagnosis)
                    ? diagnosis
                    : throw new InvalidOperationException($"ICD-10 code {id} referenced by the clinical document does not exist."))
                    .ToArray(),
                storedDocument.Prescriptions!.Select(prescription =>
                {
                    int drugId = prescription.DrugId
                        ?? throw new InvalidOperationException("A clinical document prescription drug ID is missing.");
                    DrugResponse drug = drugsById.TryGetValue(drugId, out DrugResponse? responseDrug)
                        ? responseDrug
                        : throw new InvalidOperationException($"Drug {drugId} referenced by the clinical document does not exist.");

                    return new PrescriptionItemResponse(
                        drugId,
                        drug,
                        prescription.DosageText,
                        prescription.Packs,
                        prescription.IsChronic,
                        prescription.PreviousRequestId);
                }).ToArray(),
                document.SignedAt,
                document.Version,
                document.CreatedAt);
        }

        private static ConditionResponse ToResponse(Condition condition)
        {
            return new ConditionResponse(
                condition.Id,
                condition.PatientId,
                condition.Icd10Id,
                MapIcd10(condition.Icd10
                    ?? throw new InvalidOperationException("The condition ICD-10 code is missing.")),
                condition.ClinicalStatus,
                condition.OnsetDate,
                condition.Note,
                condition.RecordedById,
                condition.RecordedAt);
        }

        private static MedicationRequestResponse ToResponse(MedicationRequest request)
        {
            return new MedicationRequestResponse(
                request.Id,
                request.PatientId,
                request.EncounterId,
                request.PrescriberId,
                request.DrugId,
                MapDrug(request.Drug
                    ?? throw new InvalidOperationException("The medication request drug is missing.")),
                request.PreviousRequestId,
                request.Status,
                request.DosageText,
                request.Packs,
                request.IsChronic,
                request.CreatedAt);
        }

        private static Icd10Response MapIcd10(Icd10 code)
        {
            return new Icd10Response(code.Id, code.Code, code.DisplaySk, code.DualCodingMark);
        }

        private static DrugResponse MapDrug(Drug drug)
        {
            return new DrugResponse(
                drug.Id,
                drug.SuklCode,
                drug.Name,
                drug.Supplement,
                drug.AtcCode,
                drug.ActiveSubstance,
                drug.Strength,
                drug.IsActive);
        }

        private static StoredClinicalDocument DeserializeStoredDocument(string content)
        {
            return JsonSerializer.Deserialize<StoredClinicalDocument>(content, JsonOptions)
                ?? throw new InvalidOperationException("The clinical document content is invalid.");
        }

        private sealed class StoredClinicalDocument
        {
            public string? Anamnesis { get; set; }
            public string? Objective { get; set; }
            public string? Evaluation { get; set; }
            public string? Recommendations { get; set; }
            public UsgContentDto? Usg { get; set; }
            public List<int>? Icd10Ids { get; set; } = [];
            public List<PrescriptionItemRequest>? Prescriptions { get; set; } = [];
        }
    }
}
