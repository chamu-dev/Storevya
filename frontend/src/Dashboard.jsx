
import { useEffect, useState } from 'react'
import './Dashboard.css'

function Dashboard({
  user,
  onLogout,
  onOpenMarketplace,
  onUserUpdate
}) {
  const [products, setProducts] = useState([])
  const [activePage, setActivePage] = useState('overview')
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [image, setImage] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [orders, setOrders] = useState([])
  const [ordersLoading, setOrdersLoading] = useState(true)
  const [updatingOrderId, setUpdatingOrderId] = useState(null)

  // Top Selling Products Analytics
  const [topSellingProducts, setTopSellingProducts] = useState([])
  const [topProductsLoading, setTopProductsLoading] = useState(true)

  // Profile Settings
  const [profileData, setProfileData] = useState({
    full_name: user?.full_name || '',
    email: user?.email || '',
    store_name: user?.store_name || ''
  })

  const [profileSaving, setProfileSaving] = useState(false)
  const [isEditingProfile, setIsEditingProfile] = useState(false)

  // Change Password Settings
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  })

  const [passwordSaving, setPasswordSaving] = useState(false)

  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  })

  const [passwordMessage, setPasswordMessage] = useState('')
  const [passwordMessageType, setPasswordMessageType] = useState('')

  const [formData, setFormData] = useState({
    product_name: '',
    description: '',
    price: '',
    category: '',
    stock_quantity: ''
  })

  const pageDetails = {
    overview: {
      title: 'Overview',
      description: "Welcome back! Here's what's happening with your store."
    },
    products: {
      title: 'My Products',
      description: 'Manage and monitor your store inventory.'
    },
    orders: {
      title: 'Customer Orders',
      description: 'Manage customer orders and delivery details.'
    },
    store: {
      title: 'My Store',
      description: 'View and share your online store.'
    },
    analytics: {
      title: 'Analytics',
      description: 'Understand your business performance.'
    },
    settings: {
      title: 'Settings',
      description: 'Manage your seller account information.'
    }
  }

  const resetForm = () => {
    setFormData({
      product_name: '',
      description: '',
      price: '',
      category: '',
      stock_quantity: ''
    })

    setImage(null)
    setEditingId(null)
    setShowForm(false)
  }

  // Fetch Products
  const fetchProducts = async () => {
    try {
      const token = localStorage.getItem('storevya_token')

      const response = await fetch(
        'http://localhost:5000/api/products',
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      const responseText = await response.text()
      let data

      try {
        data = JSON.parse(responseText)
      } catch {
        throw new Error(
          'Server returned an invalid response. Check the backend server and API route.'
        )
      }

      if (!response.ok) {
        throw new Error(data.message || 'Failed to load products')
      }

      setProducts(data.products || [])
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  // Fetch Orders
  const fetchOrders = async () => {
    setOrdersLoading(true)

    try {
      const token = localStorage.getItem('storevya_token')

      const response = await fetch(
        'http://localhost:5000/api/orders',
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to load orders')
      }

      setOrders(Array.isArray(data.orders) ? data.orders : [])
    } catch (error) {
      setMessage(error.message)
    } finally {
      setOrdersLoading(false)
    }
  }

  // Fetch Top Selling Products
  const fetchTopSellingProducts = async () => {
    setTopProductsLoading(true)

    try {
      const token = localStorage.getItem('storevya_token')

      const response = await fetch(
        'http://localhost:5000/api/products/analytics/top-selling',
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(
          data.message || 'Failed to load top selling products'
        )
      }

      setTopSellingProducts(
        Array.isArray(data.products) ? data.products : []
      )
    } catch (error) {
      console.error('Top selling products error:', error)
      setTopSellingProducts([])
    } finally {
      setTopProductsLoading(false)
    }
  }

  // Load Dashboard Data
  useEffect(() => {
    fetchProducts()
    fetchOrders()
    fetchTopSellingProducts()
  }, [])

  const changePage = (page) => {
    setActivePage(page)
    setMessage('')
    setShowForm(false)
    setEditingId(null)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  // Edit Product
  const handleEdit = (product) => {
    setEditingId(product.id)

    setFormData({
      product_name: product.product_name,
      description: product.description || '',
      price: product.price,
      category: product.category,
      stock_quantity: product.stock_quantity
    })

    setImage(null)
    setMessage('')
    setShowForm(true)
    setActivePage('products')

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Delete Product
  const handleDelete = async (id) => {
    const confirmDelete = window.confirm(
      'Are you sure you want to delete this product?'
    )

    if (!confirmDelete) return

    try {
      const token = localStorage.getItem('storevya_token')

      const response = await fetch(
        `http://localhost:5000/api/products/${id}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Delete failed')
      }

      setMessage('Product deleted successfully!')
      await fetchProducts()
    } catch (error) {
      setMessage(error.message)
    }
  }

  // Product Status
  const handleStatusChange = async (product) => {
    const newStatus =
      product.status === 'active' ? 'inactive' : 'active'

    try {
      const token = localStorage.getItem('storevya_token')

      const response = await fetch(
        `http://localhost:5000/api/products/${product.id}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            status: newStatus
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Status update failed')
      }

      setMessage('Product status updated!')
      await fetchProducts()
    } catch (error) {
      setMessage(error.message)
    }
  }

  // Add / Update Product
  const handleSubmit = async (e) => {
    e.preventDefault()

    setSaving(true)
    setMessage('')

    try {
      const token = localStorage.getItem('storevya_token')
      const uploadData = new FormData()

      Object.entries(formData).forEach(([key, value]) => {
        uploadData.append(key, value)
      })

      if (image) {
        uploadData.append('image', image)
      }

      const response = await fetch(
        editingId
          ? `http://localhost:5000/api/products/${editingId}`
          : 'http://localhost:5000/api/products',
        {
          method: editingId ? 'PUT' : 'POST',
          headers: {
            Authorization: `Bearer ${token}`
          },
          body: uploadData
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Product save failed')
      }

      setMessage(
        editingId
          ? 'Product updated successfully!'
          : 'Product added successfully!'
      )

      resetForm()
      await fetchProducts()
    } catch (error) {
      setMessage(error.message)
    } finally {
      setSaving(false)
    }
  }

  // Update Order Status
  const handleOrderStatusChange = async (orderId, status) => {
    setUpdatingOrderId(orderId)
    setMessage('')

    try {
      const token = localStorage.getItem('storevya_token')

      const response = await fetch(
        `http://localhost:5000/api/orders/${orderId}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ status })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to update order status')
      }

      setMessage('Order status updated successfully!')

      await fetchOrders()
      await fetchTopSellingProducts()
    } catch (error) {
      setMessage(error.message)
    } finally {
      setUpdatingOrderId(null)
    }
  }

  // Profile handlers
  const handleProfileChange = (e) => {
    setProfileData({
      ...profileData,
      [e.target.name]: e.target.value
    })
  }

  const handleProfileSave = async (e) => {
    e.preventDefault()

    setProfileSaving(true)
    setMessage('')

    try {
      const token = localStorage.getItem('storevya_token')

      const response = await fetch(
        'http://localhost:5000/api/auth/profile',
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify(profileData)
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Profile update failed')
      }

      onUserUpdate?.(data.user)

      setProfileData({
        full_name: data.user.full_name,
        email: data.user.email,
        store_name: data.user.store_name
      })

      setIsEditingProfile(false)
      setMessage('Profile updated successfully!')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setProfileSaving(false)
    }
  }

  // Change Password handlers
  const handlePasswordChange = (e) => {
    setPasswordData({
      ...passwordData,
      [e.target.name]: e.target.value
    })
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()

    setPasswordMessage('')
    setPasswordMessageType('')

    if (passwordData.newPassword.length < 8) {
      setPasswordMessage(
        'New password must contain at least 8 characters.'
      )
      setPasswordMessageType('error')
      return
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordMessage('New passwords do not match.')
      setPasswordMessageType('error')
      return
    }

    if (passwordData.currentPassword === passwordData.newPassword) {
      setPasswordMessage(
        'New password must be different from current password.'
      )
      setPasswordMessageType('error')
      return
    }

    setPasswordSaving(true)

    try {
      const token = localStorage.getItem('storevya_token')

      const response = await fetch(
        'http://localhost:5000/api/auth/change-password',
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            currentPassword: passwordData.currentPassword,
            newPassword: passwordData.newPassword
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Password update failed')
      }

      setPasswordMessage('Password changed successfully!')
      setPasswordMessageType('success')

      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      })

      setShowPasswords({
        current: false,
        new: false,
        confirm: false
      })

    } catch (error) {
      setPasswordMessage(error.message)
      setPasswordMessageType('error')
    } finally {
      setPasswordSaving(false)
    }
  }

  // Dashboard calculations
  const totalStock = products.reduce(
    (total, product) =>
      total + Number(product.stock_quantity || 0),
    0
  )

  const totalValue = products.reduce(
    (total, product) =>
      total + Number(product.price || 0) * Number(product.stock_quantity || 0),
    0
  )

  const totalOrders = orders.length

  const completedOrders = orders.filter(
    order => order.order_status === 'completed'
  )

  const completedRevenue = completedOrders.reduce(
    (total, order) => total + Number(order.total_amount || 0),
    0
  )

  // Monthly revenue - last 6 months
  const monthlyRevenue = (() => {
    const now = new Date()

    const months = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(
        now.getFullYear(),
        now.getMonth() - (5 - index),
        1
      )

      return {
        key: `${date.getFullYear()}-${date.getMonth()}`,
        label: date.toLocaleString('en-US', { month: 'short' }),
        revenue: 0
      }
    })

    completedOrders.forEach(order => {
      if (!order.created_at) return

      const date = new Date(order.created_at)

      if (Number.isNaN(date.getTime())) return

      const key = `${date.getFullYear()}-${date.getMonth()}`
      const month = months.find(item => item.key === key)

      if (month) {
        month.revenue += Number(order.total_amount) || 0
      }
    })

    return months
  })()

  const highestMonthlyRevenue = Math.max(
    ...monthlyRevenue.map(month => month.revenue),
    1
  )

  const currentMonthRevenue = monthlyRevenue[5].revenue
  const previousMonthRevenue = monthlyRevenue[4].revenue

  const revenueChange = previousMonthRevenue > 0
    ? (
        (currentMonthRevenue - previousMonthRevenue) /
        previousMonthRevenue
      ) * 100
    : null

  const activeProducts = products.filter(
    product => product.status !== 'inactive'
  ).length

  const pendingOrders = orders.filter(
    order => order.order_status === 'pending'
  ).length

  const money = (value) =>
    Number(value || 0).toLocaleString('en-LK', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })

  const categories = [
    'All',
    ...new Set(products.map(product => product.category))
  ]

  const filteredProducts = products.filter(product => {
    const matchesSearch = (product.product_name || '')
      .toLowerCase()
      .includes(searchTerm.toLowerCase())

    const matchesCategory =
      selectedCategory === 'All' ||
      product.category === selectedCategory

    return matchesSearch && matchesCategory
  })

  const storeLink = user?.id
    ? `${window.location.origin}/?store=${user.id}&name=${encodeURIComponent(user.store_name || 'My Store')}`
    : ''

  const copyStoreLink = async () => {
    try {
      await navigator.clipboard.writeText(storeLink)
      setMessage('Store link copied successfully!')
    } catch {
      setMessage('Unable to copy link. Please copy it manually.')
    }
  }

  return (
    <div className="dashboard">

      {/* SIDEBAR */}
      <aside className="sidebar">

        <h2 className="dashboard-logo">
          Storevya<span>.</span>
        </h2>

        <p className="menu-title">WORKSPACE</p>

        <nav>
          <a
            href="#overview"
            className={activePage === 'overview' ? 'active' : ''}
            onClick={(e) => {
              e.preventDefault()
              changePage('overview')
            }}
          >
            <span className="nav-icon">▦</span>
            Overview
          </a>

          <a
            href="#products"
            className={activePage === 'products' ? 'active' : ''}
            onClick={(e) => {
              e.preventDefault()
              changePage('products')
            }}
          >
            <span className="nav-icon">▣</span>
            My Products
          </a>

          <a
            href="#orders"
            className={activePage === 'orders' ? 'active' : ''}
            onClick={(e) => {
              e.preventDefault()
              changePage('orders')
            }}
          >
            <span className="nav-icon">▤</span>
            Orders
          </a>

          <a
            href="#store"
            className={activePage === 'store' ? 'active' : ''}
            onClick={(e) => {
              e.preventDefault()
              changePage('store')
            }}
          >
            <span className="nav-icon">◫</span>
            My Store
          </a>

          <a
            href="#marketplace"
            onClick={(e) => {
              e.preventDefault()
              onOpenMarketplace?.()
            }}
          >
            <span className="nav-icon">🛍</span>
            Marketplace
          </a>

          <a
            href="#analytics"
            className={activePage === 'analytics' ? 'active' : ''}
            onClick={(e) => {
              e.preventDefault()
              changePage('analytics')
            }}
          >
            <span className="nav-icon">▥</span>
            Analytics
          </a>

          <a
            href="#settings"
            className={activePage === 'settings' ? 'active' : ''}
            onClick={(e) => {
              e.preventDefault()
              changePage('settings')
            }}
          >
            <span className="nav-icon">⚙</span>
            Settings
          </a>
        </nav>

        <div className="sidebar-bottom">

          <div className="sidebar-help">
            <strong>Need help?</strong>
            <p>We're here to support your business.</p>
          </div>

          <button type="button" onClick={onLogout}>
            ↪ Sign Out
          </button>

        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="dashboard-main">

        {/* HEADER */}
        <header className="dashboard-header">

          <div className="page-heading">
            <h1>{pageDetails[activePage].title}</h1>
            <p>{pageDetails[activePage].description}</p>
          </div>

          <div className="profile">

            <div className="profile-avatar">
              {user?.full_name?.charAt(0)?.toUpperCase() || 'S'}
            </div>

            <div className="profile-details">
              <strong>{user?.full_name || 'Seller'}</strong>
              <small>Store Owner</small>
            </div>

          </div>
        </header>

        {message && (
          <p className="product-message">
            {message}
          </p>
        )}

        {/* OVERVIEW PAGE */}
        {activePage === 'overview' && (
          <>
            <section className="welcome-section">

              <div>
                <span className="welcome-label">
                  YOUR BUSINESS AT A GLANCE
                </span>

                <h2>
                  Welcome, {user?.full_name?.split(' ')[0] || 'Seller'} 👋
                </h2>

                <p>
                  Keep track of your business and grow with Storevya.
                </p>
              </div>

              <button
                className="action-button"
                onClick={() => {
                  resetForm()
                  setMessage('')
                  changePage('products')
                  setShowForm(true)
                }}
              >
                + Add New Product
              </button>

            </section>

            <section className="stats-grid">

              <div className="stat-card">
                <span className="stat-icon">↗</span>
                <p>Completed Revenue</p>
                <h2>Rs. {money(completedRevenue)}</h2>
                <small>Completed orders only</small>
              </div>

              <div className="stat-card">
                <span className="stat-icon">▤</span>
                <p>Total Orders</p>
                <h2>{totalOrders}</h2>
                <small>Orders received</small>
              </div>

              <div className="stat-card">
                <span className="stat-icon">▣</span>
                <p>Total Products</p>
                <h2>{products.length}</h2>
                <small>Products listed</small>
              </div>

              <div className="stat-card">
                <span className="stat-icon">▥</span>
                <p>Total Stock</p>
                <h2>{totalStock}</h2>
                <small>Available units</small>
              </div>

            </section>

            <section className="analytics-card">

              <div className="section-heading">
                <div>
                  <h3>Business Overview</h3>
                  <p>Your inventory performance</p>
                </div>

                <span className="period-label">
                  All Products
                </span>
              </div>

              <div className="inventory-summary">

                <div>
                  <small>Total Inventory Value</small>
                  <h2>Rs. {money(totalValue)}</h2>
                </div>

                <div>
                  <small>Products Listed</small>
                  <h2>{products.length}</h2>
                </div>

              </div>

              <div className="inventory-bar">
                <div
                  style={{
                    width: products.length ? '100%' : '0%'
                  }}
                />
              </div>

              <small className="chart-note">
                Inventory value is calculated using current product prices and stock quantities.
              </small>

            </section>

            <section className="content-card">

              <div className="products-heading">
                <div>
                  <h3>Recent Orders</h3>
                  <p>Your latest customer orders.</p>
                </div>

                <button
                  className="action-button"
                  onClick={() => changePage('orders')}
                >
                  View All Orders
                </button>
              </div>

              <div className="product-table-wrap">
                <table className="product-table">
                  <thead>
                    <tr>
                      <th>ORDER</th>
                      <th>CUSTOMER</th>
                      <th>TOTAL</th>
                      <th>STATUS</th>
                    </tr>
                  </thead>

                  <tbody>
                    {ordersLoading ? (
                      <tr>
                        <td colSpan="4">Loading orders...</td>
                      </tr>
                    ) : orders.length === 0 ? (
                      <tr>
                        <td colSpan="4">No orders received yet.</td>
                      </tr>
                    ) : (
                      [...orders].slice(0, 5).map(order => (
                        <tr key={order.id}>
                          <td>#{order.id}</td>
                          <td>{order.customer_name}</td>
                          <td>Rs. {money(order.total_amount)}</td>
                          <td>
                            <span className={`order-status status-${order.order_status}`}>
                              {order.order_status}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

            </section>
          </>
        )}

        {/* PRODUCTS PAGE */}
        {activePage === 'products' && (
          <section className="content-card" id="products">

            <div className="products-heading">

              <div>
                <h3>My Products</h3>
                <p>Manage and monitor your store inventory.</p>
              </div>

              <button
                className="action-button"
                onClick={() => {
                  if (showForm) {
                    resetForm()
                  } else {
                    resetForm()
                    setShowForm(true)
                  }
                  setMessage('')
                }}
              >
                {showForm ? 'Cancel' : '+ Add Product'}
              </button>

            </div>

            {showForm && (
              <form
                className="product-form"
                onSubmit={handleSubmit}
              >

                <h3>
                  {editingId ? 'Edit Product' : 'Add New Product'}
                </h3>

                <div className="form-field">
                  <label>Product Name</label>
                  <input
                    name="product_name"
                    value={formData.product_name}
                    onChange={handleChange}
                    placeholder="Enter product name"
                    required
                  />
                </div>

                <div className="form-field">
                  <label>Description</label>
                  <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    placeholder="Product description"
                  />
                </div>

                <div className="form-field">
                  <label>Price (LKR)</label>
                  <input
                    type="number"
                    name="price"
                    min="0.01"
                    step="0.01"
                    value={formData.price}
                    onChange={handleChange}
                    placeholder="Enter price"
                    required
                  />
                </div>

                <div className="form-field">
                  <label>Category</label>
                  <input
                    name="category"
                    value={formData.category}
                    onChange={handleChange}
                    placeholder="Enter category"
                    required
                  />
                </div>

                <div className="form-field">
                  <label>Stock Quantity</label>
                  <input
                    type="number"
                    name="stock_quantity"
                    min="0"
                    step="1"
                    value={formData.stock_quantity}
                    onChange={handleChange}
                    placeholder="Enter stock quantity"
                    required
                  />
                </div>

                <div className="form-field">
                  <label>Product Image</label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) =>
                      setImage(e.target.files[0] || null)
                    }
                  />
                </div>

                {image && (
                  <div className="image-preview">
                    <img
                      src={URL.createObjectURL(image)}
                      alt="Product preview"
                    />
                    <p>{image.name}</p>
                  </div>
                )}

                <div className="form-actions">
                  <button
                    className="action-button"
                    type="submit"
                    disabled={saving}
                  >
                    {saving
                      ? 'Saving...'
                      : editingId
                        ? 'Update Product'
                        : 'Save Product'}
                  </button>

                  <button
                    className="secondary-button"
                    type="button"
                    onClick={resetForm}
                  >
                    Cancel
                  </button>
                </div>

              </form>
            )}

            <div className="product-filters">

              <input
                type="text"
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />

              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
              >
                {categories.map(category => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>

            </div>

            <div className="product-table-wrap">

              <table className="product-table">

                <thead>
                  <tr>
                    <th>PRODUCT</th>
                    <th>CATEGORY</th>
                    <th>PRICE</th>
                    <th>STOCK</th>
                    <th>STATUS</th>
                    <th>ACTIONS</th>
                  </tr>
                </thead>

                <tbody>

                  {loading ? (
                    <tr>
                      <td colSpan="6">Loading products...</td>
                    </tr>
                  ) : products.length === 0 ? (
                    <tr>
                      <td colSpan="6">
                        No products yet. Add your first product!
                      </td>
                    </tr>
                  ) : filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan="6">
                        No matching products found.
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map(product => (
                      <tr key={product.id}>

                        <td>
                          <div className="table-product">

                            {product.image ? (
                              <img
                                src={`http://localhost:5000/uploads/${product.image}`}
                                alt={product.product_name}
                              />
                            ) : (
                              <div className="table-no-image">
                                No image
                              </div>
                            )}

                            <strong>
                              {product.product_name}
                            </strong>

                          </div>
                        </td>

                        <td>{product.category}</td>

                        <td>Rs. {money(product.price)}</td>

                        <td>{product.stock_quantity}</td>

                        <td>
                          <span
                            className={
                              product.status === 'inactive'
                                ? 'status-inactive'
                                : 'status-active'
                            }
                          >
                            {product.status || 'active'}
                          </span>

                          <button
                            type="button"
                            className="table-action-button"
                            onClick={() => handleStatusChange(product)}
                          >
                            {product.status === 'inactive'
                              ? 'Activate'
                              : 'Deactivate'}
                          </button>
                        </td>

                        <td>
                          <div className="table-actions">
                            <button
                              type="button"
                              onClick={() => handleEdit(product)}
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              className="delete-button"
                              onClick={() => handleDelete(product.id)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>

                      </tr>
                    ))
                  )}

                </tbody>

              </table>

            </div>

          </section>
        )}

        {/* ORDERS PAGE */}
        {activePage === 'orders' && (
          <section className="content-card" id="orders">

            <div className="products-heading">

              <div>
                <h3>Customer Orders</h3>
                <p>View customer details and manage order status.</p>
              </div>

              <button
                type="button"
                className="action-button"
                onClick={fetchOrders}
              >
                Refresh Orders
              </button>

            </div>

            <section className="stats-grid order-stats">

              <div className="stat-card">
                <p>Total Orders</p>
                <h2>{totalOrders}</h2>
              </div>

              <div className="stat-card">
                <p>Pending Orders</p>
                <h2>{pendingOrders}</h2>
              </div>

              <div className="stat-card">
                <p>Completed Orders</p>
                <h2>{completedOrders.length}</h2>
              </div>

            </section>

            <div className="product-table-wrap">

              <table className="product-table">

                <thead>
                  <tr>
                    <th>ORDER</th>
                    <th>CUSTOMER</th>
                    <th>PHONE</th>
                    <th>DELIVERY ADDRESS</th>
                    <th>TOTAL</th>
                    <th>DATE</th>
                    <th>STATUS</th>
                  </tr>
                </thead>

                <tbody>

                  {ordersLoading ? (
                    <tr>
                      <td colSpan="7">Loading orders...</td>
                    </tr>
                  ) : orders.length === 0 ? (
                    <tr>
                      <td colSpan="7">
                        No customer orders received yet.
                      </td>
                    </tr>
                  ) : (
                    orders.map(order => (
                      <tr key={order.id}>

                        <td>#{order.id}</td>

                        <td>{order.customer_name}</td>

                        <td>
                          <a href={`tel:${order.customer_phone}`}>
                            {order.customer_phone}
                          </a>
                        </td>

                        <td>{order.customer_address}</td>

                        <td>Rs. {money(order.total_amount)}</td>

                        <td>
                          {order.created_at
                            ? new Date(order.created_at).toLocaleString()
                            : '—'}
                        </td>

                        <td>
                          {order.order_status === 'cancelled' ? (
                            <span className="order-cancelled-label">
                              ✕ Cancelled
                            </span>
                          ) : (
                            <select
                              value={order.order_status || 'pending'}
                              disabled={updatingOrderId === order.id}
                              onChange={(e) =>
                                handleOrderStatusChange(
                                  order.id,
                                  e.target.value
                                )
                              }
                              aria-label={`Status for order ${order.id}`}
                            >
                              <option value="pending">Pending</option>
                              <option value="processing">Processing</option>
                              <option value="shipped">Shipped</option>
                              <option value="delivered">Delivered</option>
                              <option value="completed">Completed</option>
                              <option value="cancelled">Cancelled</option>
                            </select>
                          )}

                          {updatingOrderId === order.id && (
                            <small> Updating...</small>
                          )}
                        </td>

                      </tr>
                    ))
                  )}

                </tbody>

              </table>

            </div>

          </section>
        )}

        {/* MY STORE PAGE */}
        {activePage === 'store' && (
          <section className="content-card">

            <div className="section-heading">
              <div>
                <h3>{user?.store_name || 'My Store'}</h3>
                <p>Your public online store.</p>
              </div>
            </div>

            <div className="welcome-section store-welcome">
              <div>
                <span className="welcome-label">
                  YOUR ONLINE STORE
                </span>

                <h2>
                  {user?.store_name || 'My Store'}
                </h2>

                <p>
                  Your products are available for customers to explore.
                </p>
              </div>
            </div>

            <div className="product-form store-link-form">

              <div className="form-field">
                <label>Your Store Link</label>
                <input
                  type="text"
                  value={storeLink}
                  readOnly
                />
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  className="action-button"
                  onClick={copyStoreLink}
                >
                  Copy Store Link
                </button>

                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => window.open(storeLink, '_blank')}
                  disabled={!storeLink}
                >
                  View My Store
                </button>
              </div>

            </div>

            <div className="inventory-summary">

              <div>
                <small>Total Products</small>
                <h2>{products.length}</h2>
              </div>

              <div>
                <small>Active Products</small>
                <h2>{activeProducts}</h2>
              </div>

            </div>

          </section>
        )}

        {/* ANALYTICS PAGE */}
        {activePage === 'analytics' && (
          <>
            <section className="stats-grid">

              <div className="stat-card">
                <span className="stat-icon">↗</span>
                <p>Completed Revenue</p>
                <h2>Rs. {money(completedRevenue)}</h2>
                <small>Completed orders only</small>
              </div>

              <div className="stat-card">
                <span className="stat-icon">▤</span>
                <p>Total Orders</p>
                <h2>{totalOrders}</h2>
                <small>All received orders</small>
              </div>

              <div className="stat-card">
                <span className="stat-icon">▣</span>
                <p>Active Products</p>
                <h2>{activeProducts}</h2>
                <small>Currently active</small>
              </div>

              <div className="stat-card">
                <span className="stat-icon">▥</span>
                <p>Inventory Value</p>
                <h2>Rs. {money(totalValue)}</h2>
                <small>Current stock value</small>
              </div>

            </section>

            {/* SALES OVERVIEW */}
            <section className="analytics-card">

              <div className="section-heading">
                <div>
                  <h3>Sales Overview</h3>
                  <p>Revenue from completed orders.</p>
                </div>
              </div>

              <div className="inventory-summary">

                <div>
                  <small>Total Revenue</small>
                  <h2>Rs. {money(completedRevenue)}</h2>
                </div>

                <div>
                  <small>Completed Orders</small>
                  <h2>{completedOrders.length}</h2>
                </div>

              </div>

              {/* MONTHLY REVENUE CHART */}
              <div className="monthly-chart-section">

                <div className="chart-title">
                  <div>
                    <h3>Monthly Revenue</h3>
                    <p>Completed order revenue over the last 6 months.</p>
                  </div>

                  <span className="period-label">
                    Last 6 Months
                  </span>
                </div>

                <div className="monthly-chart">

                  {monthlyRevenue.map(month => (
                    <div className="chart-column" key={month.key}>

                      <div className="chart-value">
                        {month.revenue > 0
                          ? `Rs. ${Math.round(month.revenue).toLocaleString('en-LK')}`
                          : '—'}
                      </div>

                      <div className="chart-bar-area">
                        <div
                          className="chart-bar"
                          style={{
                            height: `${Math.max(
                              (month.revenue / highestMonthlyRevenue) * 100,
                              month.revenue > 0 ? 5 : 0
                            )}%`
                          }}
                        />
                      </div>

                      <span className="chart-month">
                        {month.label}
                      </span>

                    </div>
                  ))}

                </div>

                {/* MONTHLY COMPARISON */}
                <div className="revenue-comparison">

                  <div>
                    <small>This Month</small>
                    <strong>Rs. {money(currentMonthRevenue)}</strong>
                  </div>

                  <div>
                    <small>Previous Month</small>
                    <strong>Rs. {money(previousMonthRevenue)}</strong>
                  </div>

                  <div>
                    <small>Monthly Change</small>

                    <strong className={
                      revenueChange === null
                        ? ''
                        : revenueChange >= 0
                          ? 'revenue-positive'
                          : 'revenue-negative'
                    }>
                      {revenueChange === null
                        ? 'No previous data'
                        : `${revenueChange >= 0 ? '+' : ''}${revenueChange.toFixed(1)}%`}
                    </strong>
                  </div>

                </div>

              </div>

            </section>

            {/* ORDER PERFORMANCE */}
            <section className="content-card">

              <div className="products-heading">
                <div>
                  <h3>Order Performance</h3>
                  <p>Current order status breakdown.</p>
                </div>
              </div>

              <div className="performance-grid">

                {[
                  'pending',
                  'processing',
                  'shipped',
                  'delivered',
                  'completed',
                  'cancelled'
                ].map(status => {

                  const count = orders.filter(
                    order => order.order_status === status
                  ).length

                  return (
                    <div className="performance-item" key={status}>
                      <small>
                        {status.charAt(0).toUpperCase() + status.slice(1)}
                      </small>

                      <h2>{count}</h2>
                    </div>
                  )
                })}

              </div>

            </section>

            {/* TOP SELLING PRODUCTS */}
            <section className="content-card top-selling-section">

              <div className="products-heading">
                <div>
                  <h3>Top Selling Products</h3>
                  <p>
                    Your best-performing products based on completed orders.
                  </p>
                </div>

                <span className="period-label">
                  Top 5 Products
                </span>
              </div>

              {topProductsLoading ? (
                <p className="chart-note">
                  Loading top selling products...
                </p>
              ) : topSellingProducts.length === 0 ? (
                <div className="empty-analytics">
                  <h3>No Sales Data Yet</h3>
                  <p>
                    Completed orders will appear here when customers purchase
                    your products.
                  </p>
                </div>
              ) : (
                <div className="top-selling-list">

                  {topSellingProducts.map((product, index) => {

                    const maxSold = Math.max(
                      ...topSellingProducts.map(item =>
                        Number(item.total_sold || 0)
                      ),
                      1
                    )

                    const sold = Number(product.total_sold || 0)
                    const revenue = Number(product.total_revenue || 0)

                    return (
                      <div
                        className="top-selling-item"
                        key={product.product_id}
                      >

                        <div className="top-selling-info">

                          <div className="top-selling-rank">
                            {index + 1}
                          </div>

                          <div className="top-selling-details">
                            <strong>{product.product_name}</strong>
                            <small>{sold} units sold</small>
                          </div>

                          <div className="top-selling-revenue">
                            <strong>Rs. {money(revenue)}</strong>
                            <small>Revenue</small>
                          </div>

                        </div>

                        <div className="top-selling-progress">
                          <div
                            style={{
                              width: `${(sold / maxSold) * 100}%`
                            }}
                          />
                        </div>

                      </div>
                    )
                  })}

                </div>
              )}

            </section>
          </>
        )}

        {/* SETTINGS PAGE */}
        {activePage === 'settings' && (
          <section className="content-card">

            <div className="section-heading">
              <div>
                <h3>Account Settings</h3>
                <p>Manage your seller account information.</p>
              </div>
            </div>

            {/* PROFILE SETTINGS */}
            <form
              className="product-form settings-form"
              onSubmit={handleProfileSave}
            >

              <div className="form-field">
                <label>Full Name</label>
                <input
                  type="text"
                  name="full_name"
                  value={profileData.full_name}
                  onChange={handleProfileChange}
                  readOnly={!isEditingProfile}
                  required
                />
              </div>

              <div className="form-field">
                <label>Email Address</label>
                <input
                  type="email"
                  name="email"
                  value={profileData.email}
                  onChange={handleProfileChange}
                  readOnly={!isEditingProfile}
                  required
                />
              </div>

              <div className="form-field">
                <label>Store Name</label>
                <input
                  type="text"
                  name="store_name"
                  value={profileData.store_name}
                  onChange={handleProfileChange}
                  readOnly={!isEditingProfile}
                  required
                />
              </div>

              <div className="form-field">
                <label>Account Type</label>
                <input
                  type="text"
                  value={user?.role || 'seller'}
                  readOnly
                />
              </div>

              {isEditingProfile ? (
                <div className="form-actions">
                  <button
                    type="submit"
                    className="primary-button"
                    disabled={profileSaving}
                  >
                    {profileSaving ? 'Saving...' : 'Save Changes'}
                  </button>

                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => {
                      setProfileData({
                        full_name: user?.full_name || '',
                        email: user?.email || '',
                        store_name: user?.store_name || ''
                      })
                      setIsEditingProfile(false)
                      setMessage('')
                    }}
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="primary-button"
                  onClick={() => setIsEditingProfile(true)}
                >
                  Edit Profile
                </button>
              )}

              {message && (
                <p className="settings-note">{message}</p>
              )}

            </form>

            {/* CHANGE PASSWORD SECTION */}
            <div className="settings-section">

              <h3>Change Password</h3>
              <p>Update your account password securely.</p>

              <form
                onSubmit={handleChangePassword}
                className="product-form"
              >

                <div className="form-field">
                  <label>Current Password</label>

                  <div className="password-field">
                    <input
                      type={showPasswords.current ? 'text' : 'password'}
                      name="currentPassword"
                      value={passwordData.currentPassword}
                      onChange={handlePasswordChange}
                      placeholder="Enter current password"
                      required
                    />

                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() =>
                        setShowPasswords(prev => ({
                          ...prev,
                          current: !prev.current
                        }))
                      }
                    >
                      {showPasswords.current ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                <div className="form-field">
                  <label>New Password</label>

                  <div className="password-field">
                    <input
                      type={showPasswords.new ? 'text' : 'password'}
                      name="newPassword"
                      value={passwordData.newPassword}
                      onChange={handlePasswordChange}
                      placeholder="Enter new password"
                      minLength={8}
                      required
                    />

                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() =>
                        setShowPasswords(prev => ({
                          ...prev,
                          new: !prev.new
                        }))
                      }
                    >
                      {showPasswords.new ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                <div className="form-field">
                  <label>Confirm New Password</label>

                  <div className="password-field">
                    <input
                      type={showPasswords.confirm ? 'text' : 'password'}
                      name="confirmPassword"
                      value={passwordData.confirmPassword}
                      onChange={handlePasswordChange}
                      placeholder="Confirm new password"
                      required
                    />

                    <button
                      type="button"
                      className="password-toggle"
                      onClick={() =>
                        setShowPasswords(prev => ({
                          ...prev,
                          confirm: !prev.confirm
                        }))
                      }
                    >
                      {showPasswords.confirm ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>

                {passwordMessage && (
                  <p
                    className={
                      passwordMessageType === 'success'
                        ? 'success-message'
                        : 'error-message'
                    }
                  >
                    {passwordMessage}
                  </p>
                )}

                <button
                  type="submit"
                  className="primary-button"
                  disabled={passwordSaving}
                >
                  {passwordSaving
                    ? 'Updating...'
                    : 'Update Password'}
                </button>

              </form>
            </div>

            {/* SETTINGS SIGN OUT */}
            <button
              type="button"
              className="secondary-button"
              onClick={onLogout}
            >
              Sign Out
            </button>

          </section>
        )}

        <footer className="dashboard-footer">
          © 2026 Storevya. Your Business. Your Digital Store.
        </footer>

      </main>
    </div>
  )
}

export default Dashboard
