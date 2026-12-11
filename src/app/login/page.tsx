import { LoginPage } from "@/presentation/screens/login"
import { authenticate } from "./actions"

export default function Page() {
  return <LoginPage action={authenticate} />
}
