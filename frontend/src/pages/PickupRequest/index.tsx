import { useEffect, useState } from 'react'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import type { CreatePickupRequestData } from '../../types/pickup-requests'
import { createPickupRequest } from '../../services/pickup-requests'
import { getPublicServices } from '../../services/services'
import type { LaundryService } from '../../types/services'

function PickupRequestPage() {
    const [services, setServices] = useState<LaundryService[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [error, setError] = useState('')

    const [formData, setFormData] = useState<CreatePickupRequestData>({
        customerName: '',
        phone: '',
        email: '',
        requestType: 'PICKUP_AND_DELIVERY',
        items: [],
    })

    const [isSubmitting, setIsSubmitting] = useState(false)
    const [success, setSuccess] = useState('')
    const [submitError, setSubmitError] = useState('')

    function handleChange(
        event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) {
        const { name, value } = event.target

        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }))
    }

    function handleRequestTypeChange(
        event: React.ChangeEvent<HTMLSelectElement>
    ) {
        setFormData((previous) => ({
            ...previous,
            requestType: event.target.value as CreatePickupRequestData['requestType'],
        }))
    }

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault()

        setSubmitError('')
        setSuccess('')

        if (
            formData.requestType === 'PICKUP_AND_DELIVERY' &&
            formData.pickupDate &&
            formData.deliveryDate &&
            formData.deliveryDate < formData.pickupDate
        ) {
            setSubmitError(
                'A data de entrega não pode ser anterior à data de recolha.'
            )
            return
        }

        setIsSubmitting(true)
        setSubmitError('')
        setSuccess('')

        try {
            const payload = {
                ...formData,
                email: formData.email || undefined,
            }

            await createPickupRequest(payload)

            setSuccess(
                'O seu pedido foi enviado com sucesso! Aguarde a nossa confirmação.'
            )
        } catch {
            setSubmitError(
                'Não foi possível enviar o pedido. Verifique os dados e tente novamente.'
            )
        } finally {
            setIsSubmitting(false)
        }
    }

    function handleServiceQuantityChange(
        serviceId: number,
        quantity: number
    ) {
        setFormData((previous) => {
            const existingItem = previous.items.find(
                (item) => item.serviceId === serviceId
            )

            let items = [...previous.items]

            if (quantity <= 0) {
                items = items.filter(
                    (item) => item.serviceId !== serviceId
                )
            } else if (existingItem) {
                items = items.map((item) =>
                    item.serviceId === serviceId
                        ? { ...item, quantity }
                        : item
                )
            } else {
                items.push({ serviceId, quantity })
            }

            return {
                ...previous,
                items,
            }
        })
    }

    useEffect(() => {
        async function loadServices() {
            try {
                const data = await getPublicServices()
                setServices(data)
            } catch {
                setError(
                    'Não foi possível carregar os serviços. Tente novamente mais tarde.'
                )
            } finally {
                setIsLoading(false)
            }
        }

        loadServices()
    }, [])

    return (
        <section className="mx-auto max-w-4xl px-6 py-16">
            <div className="mb-10">
                <p className="mb-3 text-sm font-semibold uppercase tracking-wider text-primary">
                    Serviço de recolha e entrega
                </p>

                <h1 className="text-4xl font-bold tracking-tight text-text-main">
                    Solicitar recolha
                </h1>

                <p className="mt-4 leading-7 text-text-muted">
                    Preencha o formulário para solicitar a recolha ou entrega
                    dos seus artigos. O pedido ficará pendente de confirmação.
                </p>
            </div>

            {isLoading && (
                <p className="text-text-muted">A carregar serviços...</p>
            )}

            {error && (
                <p className="rounded-lg border border-danger/30 bg-white p-4 text-danger">
                    {error}
                </p>
            )}

            {!isLoading && !error && services.length === 0 && (
                <p className="rounded-lg border border-gray-200 bg-white p-6 text-text-muted">
                    De momento, não existem serviços disponíveis.
                </p>
            )}

            {!isLoading && !error && services.length > 0 && (
                <form onSubmit={handleSubmit} className="space-y-8">
                    {success && (
                        <p className="rounded-lg border border-success/30 bg-white p-4 text-success">
                            {success}
                        </p>
                    )}

                    {submitError && (
                        <p className="rounded-lg border border-danger/30 bg-white p-4 text-danger">
                            {submitError}
                        </p>
                    )}

                    {/* Dados do cliente */}
                    <section className="rounded-card border border-gray-200 bg-white p-6">
                        <h2 className="mb-6 text-xl font-semibold text-text-main">
                            Os seus dados
                        </h2>

                        <div className="grid gap-5 md:grid-cols-2">
                            <Input
                                id="customerName"
                                name="customerName"
                                label="Nome completo"
                                type="text"
                                placeholder="O seu nome"
                                value={formData.customerName}
                                onChange={handleChange}
                                min={formData.pickupDate || undefined}
                                required
                            />

                            <Input
                                id="phone"
                                name="phone"
                                label="Telefone"
                                type="tel"
                                placeholder="Ex.: 912345678"
                                value={formData.phone}
                                onChange={handleChange}
                                required
                            />

                            <div className="md:col-span-2">
                                <Input
                                    id="email"
                                    name="email"
                                    label="Email (opcional)"
                                    type="email"
                                    placeholder="exemplo@email.com"
                                    value={formData.email}
                                    onChange={handleChange}
                                />
                            </div>
                        </div>
                    </section>

                    {/* Tipo de pedido */}
                    <section className="rounded-card border border-gray-200 bg-white p-6">
                        <h2 className="mb-6 text-xl font-semibold text-text-main">
                            Tipo de pedido
                        </h2>

                        <div>
                            <label
                                htmlFor="requestType"
                                className="mb-2 block text-sm font-medium text-text-main"
                            >
                                O que pretende?
                            </label>

                            <select
                                id="requestType"
                                name="requestType"
                                value={formData.requestType}
                                onChange={handleRequestTypeChange}
                                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                            >
                                <option value="PICKUP_AND_DELIVERY">
                                    Recolha e entrega
                                </option>

                                <option value="PICKUP_ONLY">
                                    Apenas recolha
                                </option>

                                <option value="DELIVERY_ONLY">
                                    Apenas entrega
                                </option>
                            </select>
                        </div>
                    </section>

                    {/* Moradas, datas e horários */}
                    <section className="rounded-card border border-gray-200 bg-white p-6">
                        <h2 className="mb-2 text-xl font-semibold text-text-main">
                            Moradas, datas e horários
                        </h2>

                        <p className="mb-6 text-sm text-text-muted">
                            Indique onde e quando pretende receber ou entregar os seus artigos.
                        </p>

                        {(formData.requestType === 'PICKUP_ONLY' ||
                            formData.requestType === 'PICKUP_AND_DELIVERY') && (
                                <div className="mb-8 space-y-5">
                                    <h3 className="font-semibold text-primary">
                                        Dados da recolha
                                    </h3>

                                    <Input
                                        id="pickupAddress"
                                        name="pickupAddress"
                                        label="Morada de recolha"
                                        placeholder="Rua, número, código postal e localidade"
                                        value={formData.pickupAddress || ''}
                                        onChange={handleChange}
                                        required
                                    />

                                    <div className="grid gap-5 md:grid-cols-2">
                                        <Input
                                            id="pickupDate"
                                            name="pickupDate"
                                            label="Data pretendida"
                                            type="date"
                                            value={formData.pickupDate || ''}
                                            onChange={handleChange}
                                            required
                                        />

                                        <Input
                                            id="pickupTime"
                                            name="pickupTime"
                                            label="Horário pretendido"
                                            type="time"
                                            value={formData.pickupTime || ''}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>
                                </div>
                            )}

                        {(formData.requestType === 'DELIVERY_ONLY' ||
                            formData.requestType === 'PICKUP_AND_DELIVERY') && (
                                <div className="space-y-5">
                                    <h3 className="font-semibold text-primary">
                                        Dados da entrega
                                    </h3>

                                    <Input
                                        id="deliveryAddress"
                                        name="deliveryAddress"
                                        label="Morada de entrega"
                                        placeholder="Rua, número, código postal e localidade"
                                        value={formData.deliveryAddress || ''}
                                        onChange={handleChange}
                                        required
                                    />

                                    <div className="grid gap-5 md:grid-cols-2">
                                        <Input
                                            id="deliveryDate"
                                            name="deliveryDate"
                                            label="Data pretendida"
                                            type="date"
                                            value={formData.deliveryDate || ''}
                                            onChange={handleChange}
                                            required
                                        />

                                        <Input
                                            id="deliveryTime"
                                            name="deliveryTime"
                                            label="Horário pretendido"
                                            type="time"
                                            value={formData.deliveryTime || ''}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>
                                </div>
                            )}
                    </section>
                    {/* Seleção de serviços */}
                    <section className="rounded-card border border-gray-200 bg-white p-6">
                        <h2 className="mb-2 text-xl font-semibold text-text-main">
                            Serviços pretendidos
                        </h2>

                        <p className="mb-6 text-sm text-text-muted">
                            Selecione os serviços e indique as quantidades pretendidas.
                        </p>

                        <div className="space-y-4">
                            {services.map((service) => {
                                const selectedItem = formData.items.find(
                                    (item) => item.serviceId === service.id
                                )

                                return (
                                    <div
                                        key={service.id}
                                        className="flex flex-col justify-between gap-4 rounded-lg border border-gray-200 p-4 sm:flex-row sm:items-center"
                                    >
                                        <div>
                                            <h3 className="font-semibold text-text-main">
                                                {service.name}
                                            </h3>

                                            {service.description && (
                                                <p className="mt-1 text-sm text-text-muted">
                                                    {service.description}
                                                </p>
                                            )}

                                            <p className="mt-2 font-semibold text-primary">
                                                {Number(service.price).toFixed(2)} €
                                            </p>
                                        </div>

                                        <div className="w-full sm:w-32">
                                            <label
                                                htmlFor={`service-${service.id}`}
                                                className="mb-2 block text-sm font-medium text-text-main"
                                            >
                                                Quantidade
                                            </label>

                                            <input
                                                id={`service-${service.id}`}
                                                type="number"
                                                min="0"
                                                step="1"
                                                value={selectedItem?.quantity ?? 0}
                                                onChange={(event) =>
                                                    handleServiceQuantityChange(
                                                        service.id,
                                                        Number(event.target.value)
                                                    )
                                                }
                                                className="w-full rounded-md border border-gray-300 px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
                                            />
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </section>

                    {/* Observações */}
                    <section className="rounded-card border border-gray-200 bg-white p-6">
                        <h2 className="mb-4 text-xl font-semibold text-text-main">
                            Observações adicionais
                        </h2>

                        <label
                            htmlFor="notes"
                            className="mb-2 block text-sm font-medium text-text-main"
                        >
                            Informações adicionais (opcional)
                        </label>

                        <textarea
                            id="notes"
                            name="notes"
                            rows={4}
                            value={formData.notes || ''}
                            onChange={handleChange}
                            placeholder="Indique alguma informação importante sobre o seu pedido..."
                            className="w-full rounded-md border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10"
                        />
                    </section>

                    {/* Resumo e envio */}
                    <section className="rounded-card border border-gray-200 bg-white p-6">
                        <h2 className="mb-4 text-xl font-semibold text-text-main">
                            Resumo do pedido
                        </h2>

                        <div className="space-y-2">
                            {formData.items.map((item) => {
                                const service = services.find(
                                    (service) => service.id === item.serviceId
                                )

                                if (!service) return null

                                return (
                                    <div
                                        key={item.serviceId}
                                        className="flex justify-between gap-4 text-sm"
                                    >
                                        <span className="text-text-muted">
                                            {service.name} × {item.quantity}
                                        </span>

                                        <span className="font-medium text-text-main">
                                            {(Number(service.price) * item.quantity).toFixed(2)} €
                                        </span>
                                    </div>
                                )
                            })}

                            <div className="flex justify-between border-t border-gray-200 pt-4">
                                <span className="font-semibold text-text-main">
                                    Total estimado
                                </span>

                                <span className="text-xl font-bold text-primary">
                                    {formData.items.reduce((total, item) => {
                                        const service = services.find(
                                            (service) => service.id === item.serviceId
                                        )

                                        return total + (
                                            service
                                                ? Number(service.price) * item.quantity
                                                : 0
                                        )
                                    }, 0).toFixed(2)} €
                                </span>
                            </div>
                        </div>

                        <p className="mt-4 text-sm text-text-muted">
                            O pedido ficará pendente de confirmação. O envio deste formulário
                            não representa uma recolha ou entrega agendada.
                        </p>

                        <Button
                            type="submit"
                            isLoading={isSubmitting}
                            disabled={formData.items.length === 0 || isLoading}
                            className="mt-6 w-full"
                        >
                            Enviar pedido
                        </Button>
                    </section>
                </form>
            )}
        </section>
    )
}

export default PickupRequestPage