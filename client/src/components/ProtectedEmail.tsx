import { useEffect, useState } from "react";

import { legalLinkClass } from "@/components/LegalPage";

/*
 * Kontaktadresse gegen Adress-Sammler: Im Quelltext und im JavaScript-Bündel
 * steht sie nur umgedreht und Base64-kodiert, nie als lesbares „name@domain“.
 * Erst nach dem Laden im Browser wird sie zusammengesetzt (die App braucht
 * JavaScript ohnehin).
 */
const ENCODED = "Z3JvLnNkbmFuaWRyZWZAa2xhdA==";

function decode(encoded: string) {
  return [...atob(encoded)].reverse().join("");
}

export function ProtectedEmail() {
  const [address, setAddress] = useState<string | null>(null);

  useEffect(() => {
    setAddress(decode(ENCODED));
  }, []);

  if (!address) return null;

  return (
    <a href={`mailto:${address}`} className={legalLinkClass}>
      {address}
    </a>
  );
}
