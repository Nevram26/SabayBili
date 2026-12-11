import { notFound } from "next/navigation"
import { getOrderView } from "@/application/queries"
import { currentUser, repository } from "@/infrastructure/repository"
import { receiptStorage } from "@/infrastructure/supabase/receipt-storage"
import { OrderDetails } from "@/presentation/screens/order-details"
import { signOut } from "../../login/actions"
import { editReceiptAction, handOverAction, markBoughtAction, markSoldOutAction, recordBalanceAction, recordDpAction, recordRefundAction, setRateAction } from "../actions"

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await currentUser()
  const view = await getOrderView(repository, user.id, id)
  if (!view) notFound()
  const receiptUrl = view.order.receiptPath ? await receiptStorage.signedUrl(view.order.receiptPath) : null
  return <OrderDetails view={view} account={{ email: user.email, signOut }} actions={{ recordDp: recordDpAction.bind(null, id), markBought: markBoughtAction.bind(null, id), setRate: setRateAction.bind(null, id), recordBalance: recordBalanceAction.bind(null, id), recordRefund: recordRefundAction.bind(null, id), markSoldOut: markSoldOutAction.bind(null, id), handOver: handOverAction.bind(null, id), editReceipt: editReceiptAction.bind(null, id) }} receiptUrl={receiptUrl} />
}
