import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  if (!request.cookies.get("endocare_auth")) {
    return NextResponse.redirect(new URL("/prihlasenie", request.url));
  }
}

export const config = {
  matcher: [
    "/audit/:path*",
    "/cakaren/:path*",
    "/dokumenty/:path*",
    "/kalendar/:path*",
    "/pacient-karta/:path*",
    "/pacienti/:path*",
    "/pouzivatelia/:path*",
    "/vitaly/:path*",
    "/vysetrenie/:path*",
    "/vysledky/:path*",
    "/ziadanky/:path*",
  ],
};
