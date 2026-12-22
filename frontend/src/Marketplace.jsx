
import { useEffect, useMemo, useState } from 'react'
import './Marketplace.css'

const API = 'http://localhost:5000'

function Marketplace({
  user,
  onBackToDashboard,
  onLogout,
  onLogin,
  onRegister,
  onBackHome
}) {
  const [products, setProducts] = useState([])
  const [showProductDetails, setShowProductDetails] = useState(false)
  const [detailProduct, setDetailProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [cart, setCart] = useState([])

  // Restore pending guest product after customer login
  useEffect(() => {
    if (!user || user.role !== 'customer') return

    const savedProduct = localStorage.getItem(
      'storevya_pending_product'
    )

    if (!savedProduct) return

    try {
      const product = JSON.parse(savedProduct)

      setCart(previous => {
        const existing = previous.find(
          item => item.id === product.id
        )

        if (existing) {
          return previous.map(item =>
            item.id === product.id
              ? { ...item, quantity: item.quantity + 1 }
              : item
          )
        }

        return [...previous, { ...product, quantity: 1 }]
      })

      localStorage.removeItem('storevya_pending_product')
    } catch (error) {
      localStorage.removeItem('storevya_pending_product')
      console.error('Unable to restore pending product:', error)
    }
  }, [user])

  const [showCart, setShowCart] = useState(false)
  const [checkout, setCheckout] = useState(false)
  const [customerName, setCustomerName] = useState(user?.full_name || '')
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [placingOrder, setPlacingOrder] = useState(false)
  const [message, setMessage] = useState('')
  const [orderIds, setOrderIds] = useState([])

  // Reviews states
  const [reviewSummaries, setReviewSummaries] = useState({})
  const [showReviews, setShowReviews] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState(null)
  const [productReviews, setProductReviews] = useState([])
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewText, setReviewText] = useState('')
  const [reviewLoading, setReviewLoading] = useState(false)
  const [reviewSubmitting, setReviewSubmitting] = useState(false)
  const [reviewMessage, setReviewMessage] = useState('')

  // My Orders states
  const [showMyOrders, setShowMyOrders] = useState(false)
  const [myOrders, setMyOrders] = useState([])
  const [ordersLoading, setOrdersLoading] = useState(false)
  const [ordersError, setOrdersError] = useState('')

  const token = localStorage.getItem('storevya_token')
  const isGuest = !user

  useEffect(() => {
    fetchProducts()
  }, [])

  useEffect(() => {
    if (products.length > 0) {
      fetchReviewSummaries(products)
    }
  }, [products])

  // Fetch marketplace products
  const fetchProducts = async () => {
    try {
      setLoading(true)
      setError('')

      const response = await fetch(`${API}/api/products/marketplace`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load products.')
      }

      setProducts(Array.isArray(data) ? data : data.products || [])
    } catch (err) {
      setError(err.message || 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  // Fetch public review summaries
  const fetchReviewSummaries = async productList => {
    const summaries = {}

    await Promise.all(
      productList.map(async product => {
        try {
          const response = await fetch(
            `${API}/api/reviews/product/${product.id}`
          )

          if (response.ok) {
            const data = await response.json()

            summaries[product.id] = {
              average_rating: Number(data.average_rating || 0),
              review_count: Number(data.review_count || 0)
            }
          }
        } catch (error) {
          console.error('Review summary error:', error)
        }
      })
    )

    setReviewSummaries(summaries)
  }

  // Open product reviews
  const openReviews = async product => {
    setSelectedProduct(product)
    setShowReviews(true)
    setProductReviews([])
    setReviewMessage('')
    setReviewRating(5)
    setReviewText('')
    setReviewLoading(true)

    try {
      const response = await fetch(
        `${API}/api/reviews/product/${product.id}`
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load reviews.')
      }

      setProductReviews(data.reviews || [])
    } catch (error) {
      console.error('Open reviews error:', error)
      setReviewMessage(error.message)
    } finally {
      setReviewLoading(false)
    }
  }

  // Submit customer review
  const submitReview = async event => {
    event.preventDefault()

    if (!user || user.role !== 'customer') {
      setReviewMessage('Please login as a customer to submit a review.')
      return
    }

    if (!selectedProduct) return

    try {
      setReviewSubmitting(true)
      setReviewMessage('')

      const response = await fetch(`${API}/api/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          product_id: selectedProduct.id,
          rating: reviewRating,
          review_text: reviewText
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to submit review.')
      }

      setReviewMessage('Your review was submitted successfully!')
      setReviewText('')

      await openReviews(selectedProduct)
      await fetchReviewSummaries(products)
    } catch (error) {
      setReviewMessage(error.message)
    } finally {
      setReviewSubmitting(false)
    }
  }

  // Fetch logged-in customer's orders
  const fetchMyOrders = async () => {
    if (!user || user.role !== 'customer') return

    try {
      setOrdersLoading(true)
      setOrdersError('')

      const response = await fetch(`${API}/api/orders/my-orders`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Unable to load orders.')
      }

      setMyOrders(data.orders || [])
    } catch (err) {
      setOrdersError(err.message || 'Unable to load your orders.')
    } finally {
      setOrdersLoading(false)
    }
  }

  const openMyOrders = () => {
    setShowMyOrders(true)
    setShowProductDetails(false)
    setDetailProduct(null)
    fetchMyOrders()
  }

  const categories = useMemo(
    () => ['All', ...new Set(products.map(p => p.category).filter(Boolean))],
    [products]
  )

  const filteredProducts = useMemo(() => {
    return products.filter(product => {
      const term = search.toLowerCase()

      const matchesSearch =
        product.product_name?.toLowerCase().includes(term) ||
        product.store_name?.toLowerCase().includes(term) ||
        product.seller_name?.toLowerCase().includes(term)

      const matchesCategory =
        category === 'All' || product.category === category

      return matchesSearch && matchesCategory
    })
  }, [products, search, category])

  // Add product to cart
  const addToCart = product => {
    if (!user) {
      localStorage.setItem(
        'storevya_pending_product',
        JSON.stringify(product)
      )

      onLogin?.()
      return
    }

    if (user.role !== 'customer') {
      setMessage('Please login with a customer account to shop.')
      return
    }

    const existing = cart.find(item => item.id === product.id)

    if (existing && existing.quantity >= Number(product.stock_quantity)) {
      setMessage('Maximum available stock reached.')
      return
    }

    setCart(previous => {
      const current = previous.find(item => item.id === product.id)

      if (current) {
        return previous.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      }

      return [...previous, { ...product, quantity: 1 }]
    })

    setMessage('✓ Added to Cart!')
  }

  const updateQuantity = (productId, amount) => {
    setCart(previous =>
      previous.map(item => {
        if (item.id !== productId) return item

        const next = item.quantity + amount

        if (next < 1) return item

        if (next > Number(item.stock_quantity)) {
          setMessage('Maximum available stock reached.')
          return item
        }

        return { ...item, quantity: next }
      })
    )
  }

  const removeFromCart = productId => {
    setCart(previous => previous.filter(item => item.id !== productId))
  }

  const cartTotal = cart.reduce(
    (total, item) => total + Number(item.price) * item.quantity,
    0
  )

  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  )

  const openCart = () => {
    setShowCart(true)
    setCheckout(false)
  }

  // Place order
  const placeOrder = async event => {
    event.preventDefault()

    if (isGuest) {
      setMessage('Please login to place your order.')
      setShowCart(false)
      onLogin?.()
      return
    }

    if (user.role !== 'customer') {
      setMessage('Please login with a customer account to place orders.')
      return
    }

    if (!cart.length) {
      setMessage('Your cart is empty.')
      return
    }

    if (!customerName.trim() || !phone.trim() || !address.trim()) {
      setMessage('Please complete all checkout details.')
      return
    }

    try {
      setPlacingOrder(true)
      setMessage('')

      const response = await fetch(`${API}/api/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          customer_name: customerName.trim(),
          customer_phone: phone.trim(),
          customer_address: address.trim(),
          items: cart.map(item => ({
            product_id: item.id,
            quantity: item.quantity
          }))
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Order could not be placed.')
      }

      const ids = data.order_ids ||
        data.orders?.map(order => order.order_id || order.id) ||
        (data.order_id ? [data.order_id] : [])

      setOrderIds(ids)
      setCart([])
      setCheckout(false)
      setShowCart(false)
      setMessage('Your order has been placed successfully!')

      if (user?.role === 'customer') {
        fetchMyOrders()
      }
    } catch (err) {
      setMessage(err.message || 'Unable to place order.')
    } finally {
      setPlacingOrder(false)
    }
  }

  const formatPrice = amount =>
    Number(amount || 0).toLocaleString('en-LK', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })

  const getStatusClass = status => {
    const value = String(status || 'pending').toLowerCase()
    return value.replace(/\s+/g, '-')
  }

  const getOrderProgress = status => {
    const value = String(status || 'pending').toLowerCase()

    if (value === 'completed' || value === 'delivered') return 3
    if (value === 'shipped') return 2
    if (value === 'processing') return 1
    if (value === 'pending') return 0

    return -1
  }

  return (
    <div className="market-layout">
      <header className="market-navbar">
        <div className="market-nav-brand">
          <h1>Storevya<span>.</span></h1>
          <small>Your Digital Marketplace</small>
        </div>

        <nav className="market-nav-links">
          <button
            className={!showMyOrders ? 'active' : ''}
            onClick={() => {
              setShowMyOrders(false)
              setShowProductDetails(false)
              setDetailProduct(null)
            }}
          >
            Explore
          </button>

          {user?.role === 'customer' && (
            <button
              className={showMyOrders ? 'active' : ''}
              onClick={openMyOrders}
            >
              My Orders
            </button>
          )}

         
{user?.role === 'seller' && (
  <button onClick={onBackToDashboard}>
    Seller Dashboard
  </button>
)}

{user?.role === 'customer' && (
  <button onClick={onBackToDashboard}>
    My Dashboard
  </button>
)}


          {isGuest && (
            <button onClick={onBackHome}>
              Home
            </button>
          )}
        </nav>

        <div className="market-nav-actions">
          {user ? (
            <>
              <span className="market-welcome-user">
                Hello, {user.full_name || 'User'}
              </span>

              <button className="market-cart-btn" onClick={openCart}>
                🛒 Cart <span>({cartCount})</span>
              </button>

              <button className="market-logout-btn" onClick={onLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <button
                className="market-logout-btn"
                onClick={onLogin}
              >
                Login
              </button>

              <button
                className="market-cart-btn"
                onClick={() => onRegister?.('customer')}
              >
                Register
              </button>

              <button
                className="market-cart-btn"
                onClick={openCart}
              >
                🛒 Cart ({cartCount})
              </button>
            </>
          )}
        </div>
      </header>

      {/* PRODUCT DETAILS PAGE */}
      {showProductDetails && detailProduct ? (
        <main className="market-content market-product-details-page">
          <button
            className="market-details-back"
            onClick={() => {
              setShowProductDetails(false)
              setDetailProduct(null)
            }}
          >
            ← Back to Marketplace
          </button>

          <div className="market-details-layout">

            {/* Product Image */}
            <div className="market-details-image">
              {detailProduct.image ? (
                <img
                  src={`${API}/uploads/${detailProduct.image}`}
                  alt={detailProduct.product_name}
                  onError={e => {
                    e.currentTarget.style.display = 'none'
                  }}
                />
              ) : (
                <div className="market-no-image">
                  <span>✦</span>
                  <p>Image coming soon</p>
                </div>
              )}
            </div>

            {/* Product Information */}
            <div className="market-details-info">
              <span className="market-details-category">
                {detailProduct.category}
              </span>

              <h1>{detailProduct.product_name}</h1>

              <div className="market-details-seller">
                <span>Sold by</span>
                <strong>
                  {detailProduct.store_name || detailProduct.seller_name}
                </strong>
              </div>

              <h2>
                Rs. {Number(detailProduct.price).toLocaleString('en-LK')}
              </h2>

              <p>
                {detailProduct.description || 'No description available.'}
              </p>

              <p>
                <strong>Available Stock:</strong>{' '}
                {detailProduct.stock_quantity}
              </p>

              <button
                className="market-add-btn"
                disabled={Number(detailProduct.stock_quantity) < 1}
                onClick={() => addToCart(detailProduct)}
              >
                {Number(detailProduct.stock_quantity) < 1
                  ? 'Out of Stock'
                  : 'Add to Cart +'}
              </button>

              <button
                className="market-details-review-btn"
                onClick={() => openReviews(detailProduct)}
              >
                View Reviews
              </button>
            </div>
          </div>
        </main>
      ) : !showMyOrders ? (
        <>
          {/* HERO SECTION */}
          <section className="market-hero">
            <div className="market-hero-content">
              <span className="market-eyebrow">WELCOME TO STOREVYA</span>

              <h2>
                Discover Something<span> Different.</span>
              </h2>

              <p>
                Explore unique products from independent sellers.
                Everything you love, all in one place.
              </p>

              <div className="market-search">
                <span>⌕</span>

                <input
                  type="text"
                  placeholder="Search products, stores..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />

                <button onClick={() => setSearch('')}>Clear</button>
              </div>
            </div>

            <div className="market-hero-decoration">
              <div className="market-decoration-circle"></div>

              <div className="market-decoration-card">
                <span>DISCOVER</span>
                <strong>More than<br />you expect.</strong>
                <small>Explore Storevya</small>
              </div>
            </div>
          </section>

          {/* HOMEMADE & SMALL BUSINESS BANNER */}
          <section className="market-brand-banner">
            <div className="market-brand-content">
              <span className="market-brand-eyebrow">
                MORE THAN JUST A MARKETPLACE
              </span>

              <h2>
                Every Product Has
                <span> a Story.</span>
              </h2>

              <p>
                Discover handmade creations, homemade products
                and unique finds from passionate small businesses.
                Every purchase supports someone's dream.
              </p>

              <div className="market-brand-tags">
                <span>✦ Handmade</span>
                <span>✦ Homemade</span>
                <span>✦ Small Businesses</span>
              </div>

              <button
                className="market-brand-btn"
                onClick={() => {
                  setShowMyOrders(false)
                  setCategory('All')
                  document.querySelector('.market-products-section')
                    ?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'start'
                    })
                }}
              >
                Explore Collections →
              </button>
            </div>

            <div className="market-brand-image">
              <img
                src="https://images.unsplash.com/photo-1452860606245-08befc0ff44b?auto=format&fit=crop&w=1000&q=85"
                alt="Creative workspace representing handmade and small businesses"
                loading="lazy"
              />

              <div className="market-image-caption">
                <span>MADE WITH PASSION</span>
                <strong>Created by Small Businesses.</strong>
              </div>
            </div>
          </section>

          <main className="market-content">
            {/* CATEGORY SECTION */}
            <section className="market-category-section">
              <div className="market-section-intro">
                <div>
                  <span className="market-section-label">
                    EXPLORE YOUR INTERESTS
                  </span>

                  <h2>Shop by Category</h2>
                </div>
              </div>

              <div className="market-category-list">
                {categories.map(item => (
                  <button
                    key={item}
                    className={`market-category-btn ${
                      category === item ? 'active' : ''
                    }`}
                    onClick={() => setCategory(item)}
                  >
                    {item === 'All' ? 'All Products' : item}
                  </button>
                ))}
              </div>
            </section>

            {message && (
              <div className={`market-toast ${
                message.includes('Added to Cart') ? 'success' : 'error'
              }`}>
                <span className="market-toast-icon">
                  {message.includes('Added to Cart') ? '✓' : '!'}
                </span>
                <span>{message}</span>
              </div>
            )}

            {orderIds.length > 0 && (
              <div className="market-success">
                <strong>Order placed successfully!</strong>
                <p>Order ID(s): {orderIds.join(', ')}</p>
                <p>You can view your orders from My Orders.</p>

                {user?.role === 'customer' && (
                  <button onClick={openMyOrders}>
                    View My Orders
                  </button>
                )}
              </div>
            )}

            {/* PRODUCTS SECTION */}
            <section className="market-products-section">
              <div className="market-section-heading">
                <div>
                  <span className="market-section-label">
                    THE STOREVYA COLLECTION
                  </span>

                  <h2>Discover Products</h2>
                  <p>{filteredProducts.length} products available</p>
                </div>

                <button
                  className="market-refresh-btn"
                  onClick={fetchProducts}
                  disabled={loading}
                >
                  ↻ Refresh
                </button>
              </div>

              {loading ? (
                <div className="market-empty">Loading products...</div>
              ) : error ? (
                <div className="market-empty">
                  <p>{error}</p>
                  <button onClick={fetchProducts}>Try Again</button>
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="market-empty">
                  <h3>No products found</h3>
                  <p>Try another search or category.</p>

                  <button
                    onClick={() => {
                      setSearch('')
                      setCategory('All')
                    }}
                  >
                    Show All Products
                  </button>
                </div>
              ) : (
                <div className="market-product-grid">
                  {filteredProducts.map((product, index) => (
                    <article
                      className={`market-product-card ${
                        index === 0 ? 'market-product-featured' : ''
                      }`}
                      key={product.id}
                    >
                      <div className="market-product-image">
                        {product.image ? (
                          <img
                            src={`${API}/uploads/${product.image}`}
                            alt={product.product_name}
                          />
                        ) : (
                          <div className="market-no-image">
                            <span>✦</span>
                            <p>Image coming soon</p>
                          </div>
                        )}

                        {index === 0 && (
                          <span className="market-featured-label">
                            FEATURED FIND
                          </span>
                        )}
                      </div>

                      <div className="market-product-info">
                        <div className="market-product-store">
                          <span>
                            {product.store_name || 'Storevya Seller'}
                          </span>

                          <span className="market-product-category">
                            {product.category || 'General'}
                          </span>
                        </div>

                        <h3>{product.product_name}</h3>

                        <div className="market-product-rating">
                          <span className="market-rating-stars">
                            ⭐ {Number(
                              reviewSummaries[product.id]?.average_rating || 0
                            ).toFixed(1)}
                          </span>

                          <span>
                            ({reviewSummaries[product.id]?.review_count || 0} reviews)
                          </span>

                          <button
                            type="button"
                            onClick={() => openReviews(product)}
                          >
                            View Reviews
                          </button>
                        </div>

                        <p className="market-product-description">
                          {product.description ||
                            'Discover this product on Storevya.'}
                        </p>

                        <div className="market-product-bottom">
                          <strong>Rs. {formatPrice(product.price)}</strong>
                          <span>{product.stock_quantity} available</span>
                        </div>

                        <button
                          className="market-details-btn"
                          onClick={() => {
                            setDetailProduct(product)
                            setShowProductDetails(true)
                            setShowMyOrders(false)
                          }}
                        >
                          View Details
                        </button>

                        <button
                          className="market-add-btn"
                          disabled={Number(product.stock_quantity) < 1}
                          onClick={() => addToCart(product)}
                        >
                          {Number(product.stock_quantity) < 1
                            ? 'Out of Stock'
                            : 'Add to Cart  +'}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </main>
        </>
      ) : (
        /* MY ORDERS PAGE */
        <main className="market-content market-my-orders">
          <section className="market-products-section">
            <div className="market-section-heading">
              <div>
                <span className="market-section-label">
                  YOUR STOREVYA ACCOUNT
                </span>

                <h2>My Orders</h2>
                <p>View and track your purchases.</p>
              </div>

              <button
                className="market-refresh-btn"
                onClick={fetchMyOrders}
                disabled={ordersLoading}
              >
                ↻ Refresh
              </button>
            </div>

            {ordersLoading ? (
              <div className="market-empty">Loading your orders...</div>
            ) : ordersError ? (
              <div className="market-empty">
                <p>{ordersError}</p>
                <button onClick={fetchMyOrders}>Try Again</button>
              </div>
            ) : myOrders.length === 0 ? (
              <div className="market-empty">
                <h3>No orders yet</h3>
                <p>You haven't placed any orders yet.</p>

                <button onClick={() => setShowMyOrders(false)}>
                  Start Shopping
                </button>
              </div>
            ) : (
              <div className="market-orders-list">
                {myOrders.map(order => {
                  const progress = getOrderProgress(order.order_status)
                  const status = String(
                    order.order_status || 'pending'
                  ).toLowerCase()

                  return (
                    <article
                      className="market-order-card"
                      key={order.id}
                    >
                      <div className="market-order-heading">
                        <div>
                          <span className="market-section-label">
                            ORDER ID
                          </span>

                          <h3>#{order.id}</h3>
                        </div>

                        <span
                          className={`market-order-status ${getStatusClass(
                            order.order_status
                          )}`}
                        >
                          {order.order_status || 'Pending'}
                        </span>
                      </div>

                      <p>
                        <strong>Store:</strong>{' '}
                        {order.store_name || 'Storevya Seller'}
                      </p>

                      <p>
                        <strong>Order Date:</strong>{' '}
                        {new Date(order.created_at).toLocaleDateString('en-LK')}
                      </p>

                      <div className="market-order-items">
                        {order.items?.map((item, index) => (
                          <div
                            key={`${order.id}-${item.product_id}-${index}`}
                          >
                            <span>
                              {item.product_name} × {item.quantity}
                            </span>

                            <span>
                              Rs. {formatPrice(
                                Number(item.unit_price) * Number(item.quantity)
                              )}
                            </span>
                          </div>
                        ))}
                      </div>

                      {status === 'cancelled' ? (
                        <div className="market-order-cancelled">
                          <strong>Order Cancelled</strong>
                          <p>This order has been cancelled by the seller.</p>
                        </div>
                      ) : (
                        <div className="market-order-progress">
                          {['Pending', 'Processing', 'Shipped', 'Delivered'].map(
                            (step, index) => (
                              <div
                                className={`market-progress-step ${
                                  index <= progress ? 'completed' : ''
                                }`}
                                key={step}
                              >
                                <span className="market-progress-dot">
                                  {index < progress ? '✓' : index + 1}
                                </span>

                                <span className="market-progress-label">
                                  {step}
                                </span>
                              </div>
                            )
                          )}
                        </div>
                      )}

                      <div className="market-order-total">
                        <span>Total Amount</span>

                        <strong>
                          Rs. {formatPrice(order.total_amount)}
                        </strong>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </section>
        </main>
      )}

      {/* FOOTER */}
      <footer className="market-footer">
        <div>
          <h2>Storevya<span>.</span></h2>
          <p>Your Business. Your Digital Store.</p>
        </div>

        <p>
          © {new Date().getFullYear()} Storevya. All rights reserved.
        </p>
      </footer>

      {/* REVIEWS MODAL */}
      {showReviews && selectedProduct && (
        <div
          className="market-modal-backdrop"
          onClick={() => setShowReviews(false)}
        >
          <section
            className="market-cart-panel market-reviews-panel"
            onClick={e => e.stopPropagation()}
          >
            <div className="market-panel-heading">
              <h2>Customer Reviews</h2>

              <button onClick={() => setShowReviews(false)}>
                ✕
              </button>
            </div>

            <h3>{selectedProduct.product_name}</h3>

            {reviewLoading ? (
              <p>Loading reviews...</p>
            ) : productReviews.length === 0 ? (
              <p>No reviews yet. Be the first to review!</p>
            ) : (
              <div className="market-review-list">
                {productReviews.map(review => (
                  <article
                    className="market-review-item"
                    key={review.id}
                  >
                    <div>
                      <strong>Customer #{review.customer_id}</strong>

                      <span>
                        {'⭐'.repeat(Number(review.rating))}
                      </span>
                    </div>

                    <p>
                      {review.review_text || 'No written comment.'}
                    </p>

                    <small>
                      {new Date(review.created_at).toLocaleDateString('en-LK')}
                    </small>
                  </article>
                ))}
              </div>
            )}

            {user?.role === 'customer' && (
              <form
                className="market-review-form"
                onSubmit={submitReview}
              >
                <h3>Write a Review</h3>

                <label>Your Rating</label>

                <select
                  value={reviewRating}
                  onChange={e => setReviewRating(Number(e.target.value))}
                >
                  <option value={5}>⭐⭐⭐⭐⭐ - Excellent</option>
                  <option value={4}>⭐⭐⭐⭐ - Very Good</option>
                  <option value={3}>⭐⭐⭐ - Good</option>
                  <option value={2}>⭐⭐ - Fair</option>
                  <option value={1}>⭐ - Poor</option>
                </select>

                <label>Your Review</label>

                <textarea
                  value={reviewText}
                  onChange={e => setReviewText(e.target.value)}
                  placeholder="Share your experience..."
                  maxLength={2000}
                />

                <button
                  type="submit"
                  className="market-checkout-btn"
                  disabled={reviewSubmitting}
                >
                  {reviewSubmitting ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            )}

            {isGuest && (
              <div className="market-guest-review">
                <p>Login as a customer to write a review.</p>

                <button
                  className="market-checkout-btn"
                  onClick={() => {
                    setShowReviews(false)
                    onLogin?.()
                  }}
                >
                  Login to Review
                </button>
              </div>
            )}

            {reviewMessage && (
              <p className="market-review-message">
                {reviewMessage}
              </p>
            )}
          </section>
        </div>
      )}

      {/* SHOPPING CART */}
      {showCart && (
        <div
          className="market-modal-backdrop"
          onClick={() => setShowCart(false)}
        >
          <section
            className="market-cart-panel"
            onClick={e => e.stopPropagation()}
          >
            <div className="market-panel-heading">
              <h2>{checkout ? 'Checkout' : 'Shopping Cart'}</h2>

              <button onClick={() => setShowCart(false)}>✕</button>
            </div>

            {!checkout ? (
              <>
                {cart.length === 0 ? (
                  <p className="market-empty">Your cart is empty.</p>
                ) : (
                  <>
                    <div className="market-cart-items">
                      {cart.map(item => (
                        <div className="market-cart-item" key={item.id}>
                          <div>
                            <strong>{item.product_name}</strong>
                            <small>{item.store_name}</small>

                            <p>
                              Rs. {Number(item.price).toLocaleString('en-LK')}
                            </p>
                          </div>

                          <div className="market-quantity">
                            <button
                              onClick={() => updateQuantity(item.id, -1)}
                            >
                              −
                            </button>

                            <span>{item.quantity}</span>

                            <button
                              onClick={() => updateQuantity(item.id, 1)}
                            >
                              +
                            </button>

                            <button
                              className="market-remove-btn"
                              onClick={() => removeFromCart(item.id)}
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="market-cart-total">
                      <span>Total</span>
                      <strong>Rs. {formatPrice(cartTotal)}</strong>
                    </div>

                    <button
                      className="market-checkout-btn"
                      onClick={() => {
                        if (isGuest) {
                          setShowCart(false)
                          onLogin?.()
                        } else if (user.role !== 'customer') {
                          setMessage('Please use a customer account to checkout.')
                          setShowCart(false)
                        } else {
                          setCheckout(true)
                        }
                      }}
                    >
                      {isGuest ? 'Login to Checkout' : 'Proceed to Checkout'}
                    </button>
                  </>
                )}
              </>
            ) : (
              <form
                className="market-checkout-form"
                onSubmit={placeOrder}
              >
                <label>Full Name</label>

                <input
                  value={customerName}
                  onChange={e => setCustomerName(e.target.value)}
                  required
                />

                <label>Phone Number</label>

                <input
                  type="tel"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="07XXXXXXXX"
                  required
                />

                <label>Delivery Address</label>

                <textarea
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  placeholder="Enter your full delivery address"
                  required
                />

                <div className="market-cart-total">
                  <span>Order Total</span>
                  <strong>Rs. {formatPrice(cartTotal)}</strong>
                </div>

                <button
                  className="market-checkout-btn"
                  type="submit"
                  disabled={placingOrder}
                >
                  {placingOrder ? 'Placing Order...' : 'Place Order'}
                </button>

                <button
                  type="button"
                  className="market-back-btn"
                  onClick={() => setCheckout(false)}
                >
                  Back to Cart
                </button>
              </form>
            )}
          </section>
        </div>
      )}
    </div>
  )
}

export default Marketplace
