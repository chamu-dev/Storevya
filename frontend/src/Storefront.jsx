
import { useEffect, useState } from 'react'
import './Storefront.css'

function Storefront({ sellerId, storeName = 'Storevya Store' }) {
  const [products, setProducts] = useState([])
  const [cart, setCart] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showCart, setShowCart] = useState(false)
  const [showCheckout, setShowCheckout] = useState(false)
  const [message, setMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Order Tracking states
  const [trackingId, setTrackingId] = useState('')
  const [trackingPhone, setTrackingPhone] = useState('')
  const [trackingResult, setTrackingResult] = useState(null)
  const [trackingMessage, setTrackingMessage] = useState('')
  const [isTracking, setIsTracking] = useState(false)
  const [showTracking, setShowTracking] = useState(false)
  const [customer, setCustomer] = useState({
    name: '',
    phone: '',
    address: ''
  })

  const productsUrl =
    `http://localhost:5000/api/products/public/${sellerId}`

  const fetchProducts = async () => {
    try {
      const response = await fetch(productsUrl)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to load products')
      }

      setProducts(data.products || [])
    } catch (error) {
      console.error('Could not load products:', error)
      setMessage(error.message || 'Could not load products.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProducts()
  }, [sellerId])

  const addToCart = (product) => {
    setMessage('')

    setCart(currentCart => {
      const existing = currentCart.find(
        item => item.id === product.id
      )

      if (existing) {
        if (existing.quantity >= Number(product.stock_quantity)) {
          setMessage('Maximum available stock reached!')
          return currentCart
        }

        return currentCart.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      }

      return [...currentCart, { ...product, quantity: 1 }]
    })

    setMessage(`${product.product_name} added to cart!`)
  }

  const updateQuantity = (id, change) => {
    setCart(currentCart =>
      currentCart.map(item => {
        if (item.id !== id) return item

        const newQuantity = item.quantity + change

        if (newQuantity < 1) return item

        if (newQuantity > Number(item.stock_quantity)) {
          setMessage('Maximum available stock reached!')
          return item
        }

        return { ...item, quantity: newQuantity }
      })
    )
  }

  const removeFromCart = (id) => {
    setCart(currentCart =>
      currentCart.filter(item => item.id !== id)
    )
    setMessage('Product removed from cart.')
  }

  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  )

  const cartTotal = cart.reduce(
    (total, item) =>
      total + Number(item.price) * item.quantity,
    0
  )

  const money = value =>
    Number(value).toLocaleString('en-LK', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })

  const filteredProducts = products.filter(product =>
    product.product_name
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  const handleCustomerChange = (e) => {
    setCustomer({
      ...customer,
      [e.target.name]: e.target.value
    })
  }

  // Track Customer Order
  const trackOrder = async (e) => {
    e.preventDefault()

    setTrackingMessage('')
    setTrackingResult(null)
    setIsTracking(true)

    try {
      const response = await fetch(
        'http://localhost:5000/api/orders/track',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            order_id: trackingId,
            customer_phone: trackingPhone
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Order not found')
      }

      setTrackingResult(data)
    } catch (error) {
      setTrackingMessage(error.message)
    } finally {
      setIsTracking(false)
    }
  }

  // Place Customer Order
  const placeOrder = async (e) => {
    e.preventDefault()
    setMessage('')

    if (cart.length === 0) {
      setMessage('Your cart is empty.')
      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch(
        'http://localhost:5000/api/orders',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            seller_id: sellerId,
            customer_name: customer.name,
            customer_phone: customer.phone,
            customer_address: customer.address,
            items: cart.map(item => ({
              product_id: item.id,
              quantity: item.quantity
            }))
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Order failed')
      }

      // Keep order details for customer tracking
      setTrackingId(String(data.order_id))
      setTrackingPhone(customer.phone)
      setTrackingResult(null)
      setTrackingMessage('')

      setCart([])
      setCustomer({
        name: '',
        phone: '',
        address: ''
      })

      setShowCheckout(false)
      setShowCart(false)

      setMessage(
        `Order placed successfully! Your Order ID is #${data.order_id}`
      )

      setLoading(true)
      await fetchProducts()

    } catch (error) {
      setMessage(error.message || 'Unable to place order.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="storefront">

      <header className="storefront-header">
        <div>
          <h1>{storeName}<span>.</span></h1>
          <p>Your Business. Your Digital Store.</p>
        </div>

        <button
          className="cart-button"
          onClick={() => setShowCart(!showCart)}
        >
          🛒 Cart ({cartCount})
        </button>
        <button
  className="track-open-button"
  onClick={() => setShowTracking(true)}
>
  Track Order
</button>
      </header>

      <section className="storefront-hero">
        <span>WELCOME TO OUR STORE</span>
        <h2>Find Something You Love.</h2>
        <p>Explore our collection of products.</p>

        <input
          type="text"
          placeholder="Search products..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </section>

      {message && (
        <p className="storefront-message">{message}</p>
      )}

      {/* Customer Order Tracking */}
      {showTracking && (
  <div className="tracking-modal-overlay">
    <section className="order-tracking tracking-modal">
      <button
        type="button"
        className="tracking-close-button"
        onClick={() => setShowTracking(false)}
      >
        ✕
      </button>
        <div className="tracking-heading">
          <h2>Track Your Order</h2>
          <p>
            Enter your Order ID and phone number to check
            your order status.
          </p>
        </div>

        <form
          className="tracking-form"
          onSubmit={trackOrder}
        >
          <label>Order ID</label>
          <input
            type="number"
            placeholder="Example: 3"
            value={trackingId}
            onChange={e => setTrackingId(e.target.value)}
            required
            min="1"
          />

          <label>Phone Number</label>
          <input
            type="tel"
            placeholder="Enter the phone number used at checkout"
            value={trackingPhone}
            onChange={e => setTrackingPhone(e.target.value)}
            required
            maxLength={20}
          />

          <button
            type="submit"
            className="track-order-button"
            disabled={isTracking}
          >
            {isTracking ? 'Checking Order...' : 'Track My Order'}
          </button>
        </form>

        {trackingMessage && (
          <p className="tracking-error">
            {trackingMessage}
          </p>
        )}

        {trackingResult && (
          <div className="tracking-result">
            <h3>Order Details</h3>

            <p>
              <strong>Order ID:</strong> #{trackingResult.order.id}
            </p>

            <p>
  <strong>Order Status:</strong>{' '}
  <span className={`order-status ${trackingResult.order.order_status}`}>
    {trackingResult.order.order_status}
  </span>
</p>

{trackingResult.order.order_status === 'cancelled' ? (
  <div className="order-cancelled">
    <strong>✕ Order Cancelled</strong>
    <p>This order has been cancelled.</p>
  </div>
) : (
  <div className="order-timeline">
    {[
      'pending',
      'processing',
      'shipped',
      'delivered',
      'completed'
    ].map((status, index) => {
      const statuses = [
        'pending',
        'processing',
        'shipped',
        'delivered',
        'completed'
      ]

      const currentIndex = statuses.indexOf(
        trackingResult.order.order_status
      )

      return (
        <div
          className={`timeline-step ${
            index <= currentIndex ? 'active' : ''
          }`}
          key={status}
        >
          <div className="timeline-circle">
            {index < currentIndex ? '✓' : index + 1}
          </div>

          <span>
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </span>
        </div>
      )
    })}
  </div>
)}

            <p>
              <strong>Order Date:</strong>{' '}
              {new Date(trackingResult.order.created_at).toLocaleString()}
            </p>

            <div className="tracking-items">
              <h4>Ordered Products</h4>

              {trackingResult.items.map((item, index) => (
                <div className="tracking-item" key={index}>
                  <span>
                    {item.product_name} × {item.quantity}
                  </span>

                  <strong>
                    Rs. {money(Number(item.unit_price) * Number(item.quantity))}
                  </strong>
                </div>
              ))}
            </div>

            <div className="tracking-total">
              <strong>Total Amount</strong>
              <h3>
                Rs. {money(trackingResult.order.total_amount)}
              </h3>
            </div>
          </div>
        )}
      </section>
    </div>
  )}

      {showCart && (
        <section className="shopping-cart">

          <div className="cart-heading">
            <h2>Your Shopping Cart</h2>
            <button onClick={() => {
              setShowCart(false)
              setShowCheckout(false)
            }}>
              Close ✕
            </button>
          </div>

          {cart.length === 0 ? (
            <p>Your cart is empty.</p>
          ) : (
            <>
              {cart.map(item => (
                <div className="cart-item" key={item.id}>
                  <div>
                    <strong>{item.product_name}</strong>
                    <p>Rs. {money(item.price)}</p>
                  </div>

                  <div className="cart-controls">
                    <button onClick={() => updateQuantity(item.id, -1)}>
                      −
                    </button>

                    <span>{item.quantity}</span>

                    <button onClick={() => updateQuantity(item.id, 1)}>
                      +
                    </button>

                    <button
                      className="remove-button"
                      onClick={() => removeFromCart(item.id)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}

              <div className="cart-total">
                <strong>Total Amount</strong>
                <h3>Rs. {money(cartTotal)}</h3>
              </div>

              {!showCheckout ? (
                <button
                  className="checkout-button"
                  onClick={() => setShowCheckout(true)}
                >
                  Proceed to Checkout
                </button>
              ) : (
                <form
                  className="checkout-form"
                  onSubmit={placeOrder}
                >
                  <h2>Customer Details</h2>

                  <label>Full Name</label>
                  <input
                    type="text"
                    name="name"
                    placeholder="Enter your full name"
                    value={customer.name}
                    onChange={handleCustomerChange}
                    required
                    maxLength={150}
                  />

                  <label>Phone Number</label>
                  <input
                    type="tel"
                    name="phone"
                    placeholder="Enter your phone number"
                    value={customer.phone}
                    onChange={handleCustomerChange}
                    required
                    maxLength={20}
                  />

                  <label>Delivery Address</label>
                  <textarea
                    name="address"
                    placeholder="Enter your complete delivery address"
                    value={customer.address}
                    onChange={handleCustomerChange}
                    required
                    maxLength={2000}
                    rows="4"
                  />

                  <div className="checkout-total">
                    <strong>Order Total</strong>
                    <h3>Rs. {money(cartTotal)}</h3>
                  </div>

                  <button
                    type="submit"
                    className="place-order-button"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'Placing Order...' : 'Place Order'}
                  </button>

                  <button
                    type="button"
                    className="back-cart-button"
                    onClick={() => setShowCheckout(false)}
                    disabled={isSubmitting}
                  >
                    Back to Cart
                  </button>
                </form>
              )}
            </>
          )}
        </section>
      )}

      <section className="storefront-products">
        <h2>Our Products</h2>

        {loading ? (
          <p>Loading products...</p>
        ) : filteredProducts.length === 0 ? (
          <p>No products available.</p>
        ) : (
          <div className="storefront-grid">
            {filteredProducts.map(product => (
              <div className="storefront-product" key={product.id}>

                {product.image ? (
                  <img
                    src={`http://localhost:5000/uploads/${product.image}`}
                    alt={product.product_name}
                  />
                ) : (
                  <div className="storefront-no-image">
                    No Image
                  </div>
                )}

                <div className="storefront-product-info">
                  <span>{product.category}</span>
                  <h3>{product.product_name}</h3>

                  <h4>Rs. {money(product.price)}</h4>

                  <p>{product.stock_quantity} available</p>

                  <button
                    className="add-cart-button"
                    onClick={() => addToCart(product)}
                    disabled={Number(product.stock_quantity) <= 0}
                  >
                    + Add to Cart
                  </button>
                </div>

              </div>
            ))}
          </div>
        )}
      </section>

      <footer className="storefront-footer">
        © 2026 Storevya. All rights reserved.
      </footer>

    </div>
  )
}

export default Storefront
