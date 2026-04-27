import NewCustomerForm from '@/features/customers/components/CustomerForm'

export default function NewCustomerPage() {
  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Nuevo cliente</h1>
        <p className="text-gray-600 mt-1">Rellene los datos para registrar un nuevo cliente.</p>
      </div>
      <NewCustomerForm />
    </div>
  )
}
