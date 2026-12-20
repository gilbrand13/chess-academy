import { Suspense } from "react";
import { ResetPassword } from "@/components/PasswordReset";

export default function Page() {
  return (
    <Suspense>
      <ResetPassword />
    </Suspense>
  );
}
