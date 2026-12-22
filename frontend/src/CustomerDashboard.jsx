import { useEffect, useState } from 'react'
import './CustomerDashboard.css'

const API = 'http://localhost:5000'

function CustomerDashboard({
    user,
    onLogout,
    onOpenMarketplace,
    onUserUpdate
}) {
    const [activeTab, setActiveTab] = useState('overview')
    const [orders, setOrders] = useState([])
    const [reviews, setReviews] = useState([])
    const [loading, setLoading] = useState(false)
    const [message, setMessage] = useState('')
    const [error, setError] = useState('')

    const [profile, setProfile] = useState({
        full_name: user.full_name || '',
        email: user.email || ''
    })

    const [passwords, setPasswords] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    })

    const token = localStorage.getItem('storevya_token')

    const authHeaders = {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
    }

    const fetchOrders = async () => {
        try {
            const response = await fetch(
                `${API}/api/orders/my-orders`,
                { headers: authHeaders }
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.message || 'Could not load orders')
            }

            setOrders(data.orders || [])
        } catch (err) {
            setError(err.message)
        }
    }

    const fetchReviews = async () => {
        try {
            const response = await fetch(
                `${API}/api/reviews/my-reviews`,
                { headers: authHeaders }
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.message || 'Could not load reviews')
            }

            setReviews(data.reviews || [])
        } catch (err) {
            setError(err.message)
        }
    }

    useEffect(() => {
        const loadDashboard = async () => {
            setLoading(true)
            await Promise.all([fetchOrders(), fetchReviews()])
            setLoading(false)
        }

        loadDashboard()
    }, [])

    const updateProfile = async (e) => {
        e.preventDefault()
        setMessage('')
        setError('')

        try {
            const response = await fetch(
                `${API}/api/auth/profile`,
                {
                    method: 'PUT',
                    headers: authHeaders,
                    body: JSON.stringify(profile)
                }
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.message || 'Profile update failed')
            }

            const updatedUser = {
                ...user,
                ...data.user
            }

            localStorage.setItem(
                'storevya_user',
                JSON.stringify(updatedUser)
            )

            onUserUpdate(updatedUser)
            setMessage('Profile updated successfully!')

        } catch (err) {
            setError(err.message)
        }
    }

    const changePassword = async (e) => {
        e.preventDefault()
        setMessage('')
        setError('')

        if (passwords.newPassword !== passwords.confirmPassword) {
            setError('New passwords do not match.')
            return
        }

        if (passwords.newPassword.length < 8) {
            setError('Password must contain at least 8 characters.')
            return
        }

        try {
            const response = await fetch(
                `${API}/api/auth/change-password`,
                {
                    method: 'PUT',
                    headers: authHeaders,
                    body: JSON.stringify({
                        currentPassword: passwords.currentPassword,
                        newPassword: passwords.newPassword
                    })
                }
            )

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.message || 'Password update failed')
            }

            setMessage('Password changed successfully!')

            setPasswords({
                currentPassword: '',
                newPassword: '',
                confirmPassword: ''
            })

        } catch (err) {
            setError(err.message)
        }
    }

    const formatDate = (date) => {
        if (!date) return 'N/A'

        return new Date(date).toLocaleDateString()
    }

    const formatMoney = (amount) => {
        return `Rs. ${Number(amount || 0).toLocaleString('en-LK', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`
    }

    const statusClass = (status) => {
        return String(status || 'pending').toLowerCase()
    }

    const totalSpent = orders
        .filter(order => order.order_status !== 'cancelled')
        .reduce(
            (total, order) => total + Number(order.total_amount || 0),
            0
        )

    const completedOrders = orders.filter(
        order => ['completed', 'delivered'].includes(
            String(order.order_status).toLowerCase()
        )
    ).length

    const renderOverview = () => (
        <>
            <div className="customer-welcome">
                <div>
                    <span className="customer-eyebrow">
                        CUSTOMER DASHBOARD
                    </span>
                    <h1>Welcome back, {user.full_name}!</h1>
                    <p>
                        Manage your orders, profile and shopping activity.
                    </p>
                </div>

                <button
                    className="customer-shop-btn"
                    onClick={onOpenMarketplace}
                >
                    <span>Explore Marketplace</span>
                    <span>→</span>
                </button>
            </div>

            <div className="customer-stats">
                <div className="customer-stat-card">
                    <span className="customer-stat-icon">📦</span>
                    <p>Total Orders</p>
                    <h2>{orders.length}</h2>
                </div>

                <div className="customer-stat-card">
                    <span className="customer-stat-icon">✅</span>
                    <p>Completed Orders</p>
                    <h2>{completedOrders}</h2>
                </div>

                <div className="customer-stat-card">
                    <span className="customer-stat-icon">⭐</span>
                    <p>My Reviews</p>
                    <h2>{reviews.length}</h2>
                </div>

                <div className="customer-stat-card">
                    <span className="customer-stat-icon">💳</span>
                    <p>Total Order Value</p>
                    <h2>{formatMoney(totalSpent)}</h2>
                </div>
            </div>

            <div className="customer-section-card">
                <div className="customer-section-heading">
                    <div>
                        <h2>Recent Orders</h2>
                        <p>Your latest shopping activity</p>
                    </div>

                    <button
                        className="customer-text-btn"
                        onClick={() => setActiveTab('orders')}
                    >
                        View All →
                    </button>
                </div>

                {orders.length === 0 ? (
                    <div className="customer-empty">
                        <span>🛍️</span>
                        <h3>No orders yet</h3>
                        <p>Your orders will appear here after shopping.</p>
                        <button onClick={onOpenMarketplace}>
                            Start Shopping
                        </button>
                    </div>
                ) : (
                    orders.slice(0, 4).map(order => (
                        <div className="customer-order-row" key={order.id}>
                            <div>
                                <strong>Order #{order.id}</strong>
                                <span>{formatDate(order.created_at)}</span>
                            </div>

                            <div>
                                <strong>{formatMoney(order.total_amount)}</strong>
                                <span>{order.store_name || 'Store'}</span>
                            </div>

                            <span className={`customer-status ${statusClass(order.order_status)}`}>
                                {order.order_status || 'Pending'}
                            </span>
                        </div>
                    ))
                )}
            </div>
        </>
    )

    const renderOrders = () => (
        <div className="customer-section-card">
            <div className="customer-section-heading">
                <div>
                    <h2>My Orders</h2>
                    <p>View your purchases and order details.</p>
                </div>
            </div>

            {orders.length === 0 ? (
                <div className="customer-empty">
                    <span>📦</span>
                    <h3>No orders found</h3>
                    <p>You haven't placed any orders yet.</p>
                    <button onClick={onOpenMarketplace}>
                        Explore Products
                    </button>
                </div>
            ) : (
                orders.map(order => (
                    <details className="customer-order-card" key={order.id}>
                        <summary>
                            <div>
                                <strong>Order #{order.id}</strong>
                                <span>{formatDate(order.created_at)}</span>
                            </div>

                            <div>
                                <strong>{formatMoney(order.total_amount)}</strong>
                                <span className={`customer-status ${statusClass(order.order_status)}`}>
                                    {order.order_status || 'Pending'}
                                </span>
                            </div>
                        </summary>

                        <div className="customer-order-details">
                            <p>
                                <strong>Store:</strong>{' '}
                                {order.store_name || 'Store'}
                            </p>

                            <p>
                                <strong>Delivery Address:</strong>{' '}
                                {order.customer_address || 'N/A'}
                            </p>

                            <p>
                                <strong>Contact:</strong>{' '}
                                {order.customer_phone || 'N/A'}
                            </p>

                            <h4>Ordered Products</h4>

                            {(order.items || []).map((item, index) => (
                                <div
                                    className="customer-item-row"
                                    key={`${order.id}-${item.product_id}-${index}`}
                                >
                                    <span>{item.product_name}</span>
                                    <span>
                                        {item.quantity} × {formatMoney(item.unit_price)}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </details>
                ))
            )}
        </div>
    )

    const renderReviews = () => (
        <div className="customer-section-card">
            <div className="customer-section-heading">
                <div>
                    <h2>My Reviews</h2>
                    <p>Products you have reviewed.</p>
                </div>
            </div>

            {reviews.length === 0 ? (
                <div className="customer-empty">
                    <span>⭐</span>
                    <h3>No reviews yet</h3>
                    <p>
                        After a product is delivered, you can share your
                        experience through the Marketplace.
                    </p>
                    <button onClick={onOpenMarketplace}>
                        Explore Marketplace
                    </button>
                </div>
            ) : (
                reviews.map(review => (
                    <div className="customer-review-card" key={review.id}>
                        <div>
                            <h3>{review.product_name || 'Product'}</h3>
                            <span className="customer-stars">
                                {'★'.repeat(Number(review.rating))}
                                {'☆'.repeat(5 - Number(review.rating))}
                            </span>
                        </div>

                        <p>
                            {review.review_text || 'No written comment.'}
                        </p>

                        <span className="customer-review-date">
                            {formatDate(review.created_at)}
                        </span>
                    </div>
                ))
            )}
        </div>
    )

    const renderProfile = () => (
        <div className="customer-section-card">
            <div className="customer-section-heading">
                <div>
                    <h2>My Profile</h2>
                    <p>Update your personal information.</p>
                </div>
            </div>

            <form className="customer-form" onSubmit={updateProfile}>
                <label>Full Name</label>
                <input
                    type="text"
                    value={profile.full_name}
                    onChange={e => setProfile({
                        ...profile,
                        full_name: e.target.value
                    })}
                    required
                />

                <label>Email Address</label>
                <input
                    type="email"
                    value={profile.email}
                    onChange={e => setProfile({
                        ...profile,
                        email: e.target.value
                    })}
                    required
                />

                <button type="submit">Save Changes</button>
            </form>
        </div>
    )

    const renderSettings = () => (
        <div className="customer-section-card">
            <div className="customer-section-heading">
                <div>
                    <h2>Account Settings</h2>
                    <p>Manage your account security.</p>
                </div>
            </div>

            <form className="customer-form" onSubmit={changePassword}>
                <label>Current Password</label>
                <input
                    type="password"
                    value={passwords.currentPassword}
                    onChange={e => setPasswords({
                        ...passwords,
                        currentPassword: e.target.value
                    })}
                    required
                />

                <label>New Password</label>
                <input
                    type="password"
                    minLength={8}
                    value={passwords.newPassword}
                    onChange={e => setPasswords({
                        ...passwords,
                        newPassword: e.target.value
                    })}
                    required
                />

                <label>Confirm New Password</label>
                <input
                    type="password"
                    minLength={8}
                    value={passwords.confirmPassword}
                    onChange={e => setPasswords({
                        ...passwords,
                        confirmPassword: e.target.value
                    })}
                    required
                />

                <button type="submit">Change Password</button>
            </form>
        </div>
    )

    return (
        <div className="customer-dashboard">
            <aside className="customer-sidebar">
                <div className="customer-brand">
                    <span>Storevya</span>
                    <small>Customer Portal</small>
                </div>

                <div className="customer-user">
                    <div className="customer-avatar">
                        {(user.full_name || 'C').charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <strong>{user.full_name}</strong>
                        <span>Customer Account</span>
                    </div>
                </div>

                <nav className="customer-nav">
                    <button
                        className={activeTab === 'overview' ? 'active' : ''}
                        onClick={() => {
                            setActiveTab('overview')
                            setMessage('')
                            setError('')
                        }}
                    >
                        <span>▦</span> Overview
                    </button>

                    <button
                        className={activeTab === 'orders' ? 'active' : ''}
                        onClick={() => {
                            setActiveTab('orders')
                            setMessage('')
                            setError('')
                        }}
                    >
                        <span>📦</span> My Orders
                    </button>

                    <button
                        className={activeTab === 'reviews' ? 'active' : ''}
                        onClick={() => {
                            setActiveTab('reviews')
                            setMessage('')
                            setError('')
                        }}
                    >
                        <span>⭐</span> My Reviews
                    </button>

                    <button
                        className={activeTab === 'profile' ? 'active' : ''}
                        onClick={() => {
                            setActiveTab('profile')
                            setMessage('')
                            setError('')
                        }}
                    >
                        <span>👤</span> My Profile
                    </button>

                    <button
                        className={activeTab === 'settings' ? 'active' : ''}
                        onClick={() => {
                            setActiveTab('settings')
                            setMessage('')
                            setError('')
                        }}
                    >
                        <span>⚙</span> Settings
                    </button>
                </nav>

                <div className="customer-sidebar-bottom">
                    <button onClick={onOpenMarketplace}>
                        🛍️ Continue Shopping
                    </button>

                    <button className="customer-logout" onClick={onLogout}>
                        ↪ Logout
                    </button>
                </div>
            </aside>

            <main className="customer-main">
                <header className="customer-topbar">
                    <div>
                        <span>STOREVYA / CUSTOMER</span>
                        <h2>
                            {activeTab === 'overview' && 'Dashboard Overview'}
                            {activeTab === 'orders' && 'My Orders'}
                            {activeTab === 'reviews' && 'My Reviews'}
                            {activeTab === 'profile' && 'My Profile'}
                            {activeTab === 'settings' && 'Account Settings'}
                        </h2>
                    </div>

                    <button
                        className="customer-top-shop"
                        onClick={onOpenMarketplace}
                    >
                        🛍️ Shop Now
                    </button>
                </header>

                <div className="customer-content">
                    {loading ? (
                        <div className="customer-loading">
                            Loading your dashboard...
                        </div>
                    ) : (
                        <>
                            {message && (
                                <div className="customer-message success">
                                    {message}
                                </div>
                            )}

                            {error && (
                                <div className="customer-message error">
                                    {error}
                                </div>
                            )}

                            {activeTab === 'overview' && renderOverview()}
                            {activeTab === 'orders' && renderOrders()}
                            {activeTab === 'reviews' && renderReviews()}
                            {activeTab === 'profile' && renderProfile()}
                            {activeTab === 'settings' && renderSettings()}
                        </>
                    )}
                </div>
            </main>
        </div>
    )
}

export default CustomerDashboard