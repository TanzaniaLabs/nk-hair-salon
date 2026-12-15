import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  SALON_EMAIL,
  SALON_NAME,
  type DiscountOffer,
  type ShopOrder,
  type ShopProduct,
} from '@/data/salon'
import { calcDiscountedPrice, createShopOrder } from '@/lib/storage'

export type BagLine = {
  product: ShopProduct
  quantity: number
}

type ShopBagModalProps = {
  open: boolean
  salonName: string
  studioEmail: string
  bag: BagLine[]
  discounts: DiscountOffer[]
  onUpdateQty: (productId: string, delta: number) => void
  onRemoveItem: (productId: string) => void
  onOrderPlaced: () => void
  onClose: () => void
}

export function ShopBagModal({
  open,
  salonName,
  studioEmail,
  bag,
  discounts,
  onUpdateQty,
  onRemoveItem,
  onOrderPlaced,
  onClose,
}: ShopBagModalProps) {
  const [fulfillment, setFulfillment] = useState<'pickup' | 'delivery'>('pickup')
  const [clientName, setClientName] = useState('')
  const [clientEmail, setClientEmail] = useState('')
  const [clientPhone, setClientPhone] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [promoCodeInput, setPromoCodeInput] = useState('')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [placedOrder, setPlacedOrder] = useState<ShopOrder | null>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return
    setPlacedOrder(null)
    setError(null)
    const activeDefault = discounts.find((d) => d.active)
    setPromoCodeInput(activeDefault?.code || '')

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, discounts])

  if (!open) return null

  const subtotal = bag.reduce((sum, line) => sum + line.product.price * line.quantity, 0)
  const normalizedCode = promoCodeInput.trim().toUpperCase()
  const matchedOffer = discounts.find(
    (offer) => offer.active && offer.code.trim().toUpperCase() === normalizedCode,
  )
  const total = matchedOffer ? calcDiscountedPrice(subtotal, matchedOffer) : subtotal
  const discountAmount = Math.max(0, subtotal - total)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (bag.length === 0) return
    setSubmitting(true)
    setError(null)
    try {
      const order = await createShopOrder({
        items: bag.map((line) => ({
          productId: line.product.id,
          name: line.product.name,
          category: line.product.category,
          unitPrice: line.product.price,
          quantity: line.quantity,
        })),
        subtotal,
        discountAmount,
        total,
        promoCode: matchedOffer?.code,
        fulfillment,
        clientName: clientName.trim(),
        clientEmail: clientEmail.trim(),
        clientPhone: clientPhone.trim(),
        deliveryAddress: fulfillment === 'delivery' ? deliveryAddress.trim() : 'Salon Pickup',
        notes: notes.trim(),
      })
      setPlacedOrder(order)
      onOrderPlaced()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order right now.')
    } finally {
      setSubmitting(false)
    }
  }

  const buildOrderMailto = () => {
    if (!placedOrder) return `mailto:${studioEmail || SALON_EMAIL}`
    const subject = encodeURIComponent(
      `${salonName || SALON_NAME} Boutique Order ${placedOrder.id}`,
    )
    const lines = placedOrder.items.map(
      (i) => `- ${i.quantity}x ${i.name} ($${i.unitPrice} each)`,
    )
    const body = encodeURIComponent(
      [
        `Hello ${salonName || SALON_NAME},`,
        ``,
        `Order ID: ${placedOrder.id}`,
        `Customer: ${placedOrder.clientName}`,
        `Email: ${placedOrder.clientEmail}`,
        `Phone: ${placedOrder.clientPhone || 'N/A'}`,
        `Fulfillment: ${placedOrder.fulfillment === 'pickup' ? 'Salon Pickup' : `Delivery (${placedOrder.deliveryAddress})`}`,
        ``,
        `Items:`,
        ...lines,
        ``,
        `Total: $${placedOrder.total}${placedOrder.promoCode ? ` (Code: ${placedOrder.promoCode})` : ''}`,
        `Notes: ${placedOrder.notes || 'None'}`,
      ].join('\n'),
    )
    return `mailto:${studioEmail || SALON_EMAIL}?subject=${subject}&body=${body}`
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shop-bag-title"
        className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-[2rem] bg-white p-6 shadow-2xl sm:my-8 sm:rounded-[2rem] md:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9a533e]">
              {salonName || SALON_NAME} · Boutique
            </p>
            <h2 id="shop-bag-title" className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
              {placedOrder ? 'Order received.' : 'Your shopping bag.'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shopping bag"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/10 text-black/60 hover:text-black"
          >
            ✕
          </button>
        </div>

        {placedOrder ? (
          <div className="mt-6 space-y-5">
            <p className="text-sm leading-6 text-black/65">
              Thank you, <strong className="text-black">{placedOrder.clientName}</strong>. Your
              boutique order has been logged for our team and we&apos;ll confirm pickup/shipping
              shortly.
            </p>
            <div className="rounded-2xl bg-[#f5f5f7] p-5 text-xs leading-6 text-black/75">
              <p>
                <strong className="text-black">Order ID:</strong> {placedOrder.id}
              </p>
              <p>
                <strong className="text-black">Items:</strong>{' '}
                {placedOrder.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
              </p>
              <p>
                <strong className="text-black">Fulfillment:</strong>{' '}
                {placedOrder.fulfillment === 'pickup'
                  ? 'Pickup at NK HAIR SALON'
                  : `Delivery · ${placedOrder.deliveryAddress}`}
              </p>
              <p>
                <strong className="text-black">Total:</strong> ${placedOrder.total}
                {placedOrder.promoCode ? ` (Promo ${placedOrder.promoCode} applied)` : ''}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href={buildOrderMailto()}
                className="rounded-full bg-black px-6 py-3 text-xs font-medium text-white"
              >
                Email Order Summary
              </a>
              <button
                type="button"
                onClick={onClose}
                className="ml-auto rounded-full px-4 py-2.5 text-xs font-medium text-black/60 hover:text-black"
              >
                Done
              </button>
            </div>
          </div>
        ) : bag.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm text-black/60">Your boutique bag is empty.</p>
            <p className="mt-1 text-xs text-black/45">
              Browse hair extensions, wigs, women&apos;s handbags, and accessories to add items.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 rounded-full bg-black px-6 py-2.5 text-xs font-medium text-white"
            >
              Browse Boutique
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            {error && (
              <div className="rounded-xl bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <div className="space-y-3">
              {bag.map((line) => (
                <div
                  key={line.product.id}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-[#f5f5f7] p-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold text-[#9a533e]">
                      {line.product.category}
                    </p>
                    <p className="truncate text-sm font-semibold">{line.product.name}</p>
                    <p className="text-xs text-black/60">
                      ${line.product.price} × {line.quantity} = $
                      {line.product.price * line.quantity}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onUpdateQty(line.product.id, -1)}
                      aria-label={`Decrease ${line.product.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-sm font-medium shadow-2xs"
                    >
                      −
                    </button>
                    <span className="w-5 text-center text-xs font-semibold">{line.quantity}</span>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(line.product.id, 1)}
                      aria-label={`Increase ${line.product.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-sm font-medium shadow-2xs"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(line.product.id)}
                      aria-label={`Remove ${line.product.name}`}
                      className="ml-1 text-xs text-black/45 hover:text-red-600"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setFulfillment('pickup')}
                className={`rounded-xl border px-3 py-2.5 text-xs font-medium ${
                  fulfillment === 'pickup'
                    ? 'border-black bg-black text-white'
                    : 'border-black/15 bg-white text-black/75'
                }`}
              >
                Salon Pickup (Free)
              </button>
              <button
                type="button"
                onClick={() => setFulfillment('delivery')}
                className={`rounded-xl border px-3 py-2.5 text-xs font-medium ${
                  fulfillment === 'delivery'
                    ? 'border-black bg-black text-white'
                    : 'border-black/15 bg-white text-black/75'
                }`}
              >
                Delivery / Shipping
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-black/70">Your name</label>
                <input
                  type="text"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Maya Lin"
                  className="mt-1 w-full rounded-xl border border-black/15 px-3 py-2 text-base sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-black/70">Email</label>
                <input
                  type="email"
                  required
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="mt-1 w-full rounded-xl border border-black/15 px-3 py-2 text-base sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-black/70">Phone</label>
                <input
                  type="tel"
                  value={clientPhone}
                  onChange={(e) => setClientPhone(e.target.value)}
                  placeholder="(404) 555-0199"
                  className="mt-1 w-full rounded-xl border border-black/15 px-3 py-2 text-base sm:text-sm"
                />
              </div>
            </div>

            {fulfillment === 'delivery' && (
              <div>
                <label className="block text-xs font-medium text-black/70">Delivery address</label>
                <input
                  type="text"
                  required
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Street address, city, state, ZIP"
                  className="mt-1 w-full rounded-xl border border-black/15 px-3 py-2 text-base sm:text-sm"
                />
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-black/70">Promo code</label>
                <input
                  type="text"
                  value={promoCodeInput}
                  onChange={(e) => setPromoCodeInput(e.target.value)}
                  placeholder="e.g. NKOPEN20"
                  className="mt-1 w-full rounded-xl border border-black/15 px-3 py-2 text-base uppercase sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-black/70">
                  Length / color / order notes
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. 22 inch natural black, gold bag..."
                  className="mt-1 w-full rounded-xl border border-black/15 px-3 py-2 text-base sm:text-sm"
                />
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-black/[0.08] pt-4">
              <div className="text-xs text-black/65">
                {discountAmount > 0 ? (
                  <>
                    <span className="line-through text-black/35">${subtotal}</span>{' '}
                    <span className="text-sm font-semibold text-[#1b6f3d]">
                      Total ${total} ({matchedOffer?.code})
                    </span>
                  </>
                ) : (
                  <span className="text-sm font-semibold text-black">Total ${total}</span>
                )}
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-full bg-black px-6 py-3 text-xs font-medium text-white disabled:opacity-50"
              >
                {submitting ? 'Placing order...' : 'Place Order Request'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
