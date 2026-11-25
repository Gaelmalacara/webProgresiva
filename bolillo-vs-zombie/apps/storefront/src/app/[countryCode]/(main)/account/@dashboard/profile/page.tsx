import { Metadata } from "next"

import ProfilePhone from "@modules/account/components/profile-phone"
import ProfilePassword from "@modules/account/components/profile-password"
import ProfileName from "@modules/account/components/profile-name"
import { notFound } from "next/navigation"
import { retrieveCustomer } from "@lib/data/customer"

export const metadata: Metadata = {
  title: "Perfil",
  description: "Consulta y actualiza la información de tu cuenta.",
}

export default async function Profile() {
  const customer = await retrieveCustomer()
  if (!customer) {
    notFound()
  }

  return (
    <div className="w-full" data-testid="profile-page-wrapper">
      <div className="mb-8 flex flex-col gap-y-4">
        <h1 className="text-2xl-semi">Mi perfil</h1>
        <p className="text-base-regular">
          Consulta tus datos personales y administra el acceso a tu cuenta.
        </p>
      </div>
      <div className="flex flex-col gap-y-8 w-full">
        <ProfileName customer={customer} />
        <Divider />
        <div data-testid="account-email-editor" className="text-sm [overflow-wrap:anywhere]">
          <p className="text-store-muted">Correo electrónico</p>
          <p className="font-semibold" data-testid="current-info">{customer.email}</p>
        </div>
        <Divider />
        <ProfilePhone customer={customer} />
        <Divider />
        <ProfilePassword />
      </div>
    </div>
  )
}

const Divider = () => {
  return <div className="h-px w-full bg-store-line" />
}
