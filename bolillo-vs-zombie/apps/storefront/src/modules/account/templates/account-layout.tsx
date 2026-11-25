import React from "react"

import AccountNav from "../components/account-nav"
import { HttpTypes } from "@medusajs/types"

interface AccountLayoutProps {
  customer: HttpTypes.StoreCustomer | null
  children: React.ReactNode
}

const AccountLayout: React.FC<AccountLayoutProps> = ({
  customer,
  children,
}) => {
  return (
    <div className="flex-1 bg-store-bg small:py-12" data-testid="account-page">
      <div className="flex-1 content-container h-full max-w-5xl mx-auto border-y border-store-line bg-store-surface text-store-text flex flex-col">
        <div className="grid min-w-0 grid-cols-1 gap-6 py-6 small:grid-cols-[200px_minmax(0,1fr)] small:gap-8 small:py-10">
          <div>{customer && <AccountNav />}</div>
          <div className="min-w-0">{children}</div>
        </div>
      </div>
    </div>
  )
}

export default AccountLayout
