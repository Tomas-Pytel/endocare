import { WaitingRoom } from "@/components/waiting-room/waiting-room";
import {
  signedUser,
  users,
  patients,
  encounters,
  appointments,
} from "@/mock/data";
import { unstable_noStore as noStore } from "next/cache";

// Simulated data fetching function
async function getWaitingRoomData() {
  noStore();

  return {
    currentUser: signedUser,
    users,
    patients,
    encounters,
    appointments,
  };
}

export default async function CakarenPage() {
  // Fetch data on the server
  const data = await getWaitingRoomData();

  // Server Actions for future backend mutations
  const handleAddToWaitingRoom = async (
    patientId: number,
    doctorId: number,
    reason: string,
  ) => {
    "use server";
    console.log("SERVER ACTION: Add to waiting room:", {
      patientId,
      doctorId,
      reason,
    });
  };

  const handleCancelEncounter = async (encounterId: number) => {
    "use server";
    console.log("SERVER ACTION: Cancel encounter ID:", encounterId);
  };

  const handleStartEncounter = async (encounterId: number) => {
    "use server";
    console.log("SERVER ACTION: Open patient ID:", encounterId);
  };

  return (
    <WaitingRoom
      currentUser={data.currentUser}
      users={data.users}
      patients={data.patients}
      encounters={data.encounters}
      appointments={data.appointments}
      onAddToWaitingRoom={handleAddToWaitingRoom}
      onCancelEncounter={handleCancelEncounter}
      onStartEncounter={handleStartEncounter}
    />
  );
}
