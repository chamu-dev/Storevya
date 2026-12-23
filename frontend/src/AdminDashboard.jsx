import API from './api'
import { useEffect, useState } from 'react'
import './AdminDashboard.css'

const ADMIN_API = `${API}/api/admin`

const ORDER_STATUSES = [
    'pending',
    'processing',
    'shipped',
    'delivered',
    'cancelled'
]

function AdminDashboard({ user, onLogout }) {
    const [section, setSection] = useState('overview')
    const [overview, setOverview] = useState(null)
    const [customers, setCustomers] = useState([])
    const [sellers, setSellers] = useState([])
    const [products, setProducts] = useState([])
    const [orders, setOrders] = useState([])
    const [reports, setReports] = useState(null)

    const [orderStatusDrafts, setOrderStatusDrafts] = useState({})
    const [updatingOrderId, setUpdatingOrderId] = useState(null)

    const [success, setSuccess] = useState('')
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')

    const [orderSearch, setOrderSearch] = useState('')
    const [orderStatusFilter, setOrderStatusFilter] = useState('all')

    // ORDER DETAILS STATES
    const [selectedOrder, setSelectedOrder] = useState(null)
    const [orderDetails, setOrderDetails] = useState(null)
    const [detailsLoading, setDetailsLoading] = useState(false)
    const [detailsError, setDetailsError] = useState('')

    const token = localStorage.getItem('storevya_token')

    const request = async (url, options = {}) => {
const response = await fetch(`${ADMIN_API}${url}`, {
            ...options,
            headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
                ...options.headers
            }
        })

        const data = await response.json()

        if (!response.ok) {
            throw new Error(data.message || 'Request failed.')
        }

        return data
    }

    // LOAD DATA
    const loadData = async () => {
        setLoading(true)
        setError('')
        setSuccess('')

        try {
            if (section === 'overview') {
                const data = await request('/overview')
                setOverview(data)
            }

            if (section === 'customers') {
                const data = await request('/users?role=customer')
                setCustomers(data.users)
            }

            if (section === 'sellers') {
                const data = await request('/users?role=seller')
                setSellers(data.users)
            }

            if (section === 'products') {
                const data = await request('/products')
                setProducts(data.products)
            }

            if (section === 'orders') {
                const data = await request('/orders')
                setOrders(data.orders)

                const drafts = {}

                data.orders.forEach((order) => {
                    drafts[order.id] = order.order_status
                })

                setOrderStatusDrafts(drafts)
            }

            if (section === 'reports') {
                const data = await request('/reports')
                setReports(data)
            }

        } catch (err) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        loadData()
    }, [section])

    // VIEW ORDER DETAILS
    const openOrderDetails = async (order) => {
        setSelectedOrder(order)
        setOrderDetails(null)
        setDetailsError('')
        setDetailsLoading(true)

        try {
            const data = await request(`/orders/${order.id}`)
            setOrderDetails(data)
        } catch (err) {
            setDetailsError(err.message)
        } finally {
            setDetailsLoading(false)
        }
    }

    const closeOrderDetails = () => {
        setSelectedOrder(null)
        setOrderDetails(null)
        setDetailsError('')
    }

    // UPDATE PRODUCT STATUS
    const updateProductStatus = async (product) => {
        const newStatus =
            product.status === 'active' ? 'inactive' : 'active'

        try {
            setError('')
            setSuccess('')

            await request(`/products/${product.id}/status`, {
                method: 'PATCH',
                body: JSON.stringify({ status: newStatus })
            })

            setProducts((current) =>
                current.map((item) =>
                    item.id === product.id
                        ? { ...item, status: newStatus }
                        : item
                )
            )

            setSuccess('Product status updated successfully.')
        } catch (err) {
            setError(err.message)
        }
    }

    // ORDER STATUS
    const handleOrderStatusChange = (orderId, status) => {
        setOrderStatusDrafts((current) => ({
            ...current,
            [orderId]: status
        }))
    }

    const updateOrderStatus = async (order) => {
        const newStatus = orderStatusDrafts[order.id]

        if (!ORDER_STATUSES.includes(newStatus)) {
            setError('Please select a valid order status.')
            return
        }

        if (newStatus === order.order_status) {
            setError('Please select a different status.')
            return
        }

        try {
            setUpdatingOrderId(order.id)
            setError('')
            setSuccess('')

            const data = await request(
                `/orders/${order.id}/status`,
                {
                    method: 'PATCH',
                    body: JSON.stringify({
                        status: newStatus
                    })
                }
            )

            setOrders((current) =>
                current.map((item) =>
                    item.id === order.id
                        ? {
                            ...item,
                            order_status: data.order_status
                        }
                        : item
                )
            )

            setSuccess(
                `Order #${order.id} status updated to ${newStatus}.`
            )

        } catch (err) {
            setError(err.message)

            setOrderStatusDrafts((current) => ({
                ...current,
                [order.id]: order.order_status
            }))
        } finally {
            setUpdatingOrderId(null)
        }
    }

    // SEARCH AND FILTER ORDERS
    const filteredOrders = orders.filter((order) => {
        const search = orderSearch.toLowerCase().trim()

        const matchesSearch =
            String(order.id).includes(search) ||
            (order.customer_name || '').toLowerCase().includes(search) ||
            (order.account_customer_name || '').toLowerCase().includes(search) ||
            (order.store_name || '').toLowerCase().includes(search)

        const matchesStatus =
            orderStatusFilter === 'all' ||
            order.order_status === orderStatusFilter

        return matchesSearch && matchesStatus
    })

    // FORMAT MONEY
    const money = (value) =>
        `Rs. ${Number(value || 0).toLocaleString('en-LK', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`

    const formatDate = (value) => {
        if (!value) return '-'

        const date = new Date(value)

        return Number.isNaN(date.getTime())
            ? '-'
            : date.toLocaleString()
    }

    // SIDEBAR MENU
    const menu = [
        { id: 'overview', icon: '◫', label: 'Overview' },
        { id: 'customers', icon: '♙', label: 'Customers' },
        { id: 'sellers', icon: '♧', label: 'Sellers' },
        { id: 'products', icon: '▣', label: 'Products' },
        { id: 'orders', icon: '▤', label: 'Orders' },
        { id: 'reports', icon: '▥', label: 'Reports & Analytics' }
    ]

    return (
        <div className="admin-layout">

            {/* SIDEBAR */}
            <aside className="admin-sidebar">

                <div className="admin-brand">
                    <h2>Storevya</h2>
                    <span>ADMIN PANEL</span>
                </div>

                <div className="admin-menu">
                    <p className="admin-menu-title">MAIN MENU</p>

                    {menu.map((item) => (
                        <button
                            key={item.id}
                            className={
                                section === item.id ? 'active' : ''
                            }
                            onClick={() => setSection(item.id)}
                        >
                            <span>{item.icon}</span>
                            {item.label}
                        </button>
                    ))}
                </div>

                <div className="admin-sidebar-bottom">
                    <p>Signed in as</p>

                    <strong>
                        {user?.full_name || 'Administrator'}
                    </strong>

                    <button onClick={onLogout}>
                        ↪ Logout
                    </button>
                </div>

            </aside>

            {/* MAIN CONTENT */}
            <main className="admin-main">

                <header className="admin-header">
                    <div>
                        <h1>
                            {menu.find(
                                (item) => item.id === section
                            )?.label}
                        </h1>

                        <p>Manage your Storevya marketplace</p>
                    </div>

                    <div className="admin-profile">
                        <span>Administrator</span>
                        <div className="admin-avatar">A</div>
                    </div>
                </header>

                {error && (
                    <div className="admin-error">
                        {error}
                        <button onClick={() => setError('')}>×</button>
                    </div>
                )}

                {success && (
                    <div className="admin-success">
                        {success}
                        <button onClick={() => setSuccess('')}>×</button>
                    </div>
                )}

                {loading ? (
                    <div className="admin-loading">
                        Loading dashboard...
                    </div>
                ) : (
                    <>

                        {/* OVERVIEW */}
                        {section === 'overview' && overview && (
                            <div className="admin-content">

                                <div className="admin-welcome">
                                    <div>
                                        <h2>
                                            Welcome to Storevya Admin
                                        </h2>

                                        <p>
                                            Here's what's happening in
                                            your marketplace.
                                        </p>
                                    </div>

                                    <span>ADMIN</span>
                                </div>

                                <div className="admin-stat-grid">

                                    <StatCard
                                        title="Total Users"
                                        value={overview.users?.total_users}
                                        icon="♙"
                                    />

                                    <StatCard
                                        title="Customers"
                                        value={overview.users?.total_customers}
                                        icon="♧"
                                    />

                                    <StatCard
                                        title="Sellers"
                                        value={overview.users?.total_sellers}
                                        icon="▣"
                                    />

                                    <StatCard
                                        title="Products"
                                        value={overview.products?.total_products}
                                        icon="▤"
                                    />

                                    <StatCard
                                        title="Total Orders"
                                        value={overview.orders?.total_orders}
                                        icon="◫"
                                    />

                                    <StatCard
                                        title="Pending Orders"
                                        value={overview.orders?.pending_orders}
                                        icon="◷"
                                    />

                                    <StatCard
                                        title="Completed Orders"
                                        value={overview.orders?.completed_orders}
                                        icon="✓"
                                    />

                                    <StatCard
                                        title="Completed Revenue"
                                        value={money(
                                            overview.revenue?.total_revenue
                                        )}
                                        icon="Rs"
                                    />

                                </div>
                            </div>
                        )}

                        {/* CUSTOMERS */}
                        {section === 'customers' && (
                            <UserTable
                                title="Customer Accounts"
                                users={customers}
                                showStore={false}
                            />
                        )}

                        {/* SELLERS */}
                        {section === 'sellers' && (
                            <UserTable
                                title="Seller Accounts"
                                users={sellers}
                                showStore
                            />
                        )}

                        {/* PRODUCTS */}
                        {section === 'products' && (
                            <div className="admin-content">

                                <h2 className="admin-section-title">
                                    All Products ({products.length})
                                </h2>

                                <div className="admin-table-wrap">
                                    <table>
                                        <thead>
                                            <tr>
                                                <th>Product</th>
                                                <th>Seller / Store</th>
                                                <th>Category</th>
                                                <th>Price</th>
                                                <th>Stock</th>
                                                <th>Status</th>
                                                <th>Action</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {products.map((product) => (
                                                <tr key={product.id}>
                                                    <td>
                                                        <strong>
                                                            {product.product_name}
                                                        </strong>
                                                    </td>

                                                    <td>
                                                        {product.store_name ||
                                                            product.seller_name ||
                                                            'Unknown'}
                                                    </td>

                                                    <td>{product.category}</td>

                                                    <td>
                                                        {money(product.price)}
                                                    </td>

                                                    <td>
                                                        {product.stock_quantity}
                                                    </td>

                                                    <td>
                                                        <span
                                                            className={`admin-status ${product.status}`}
                                                        >
                                                            {product.status}
                                                        </span>
                                                    </td>

                                                    <td>
                                                        <button
                                                            className="admin-action-btn"
                                                            onClick={() =>
                                                                updateProductStatus(product)
                                                            }
                                                        >
                                                            {product.status === 'active'
                                                                ? 'Deactivate'
                                                                : 'Activate'}
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>

                                    {products.length === 0 && (
                                        <p className="admin-empty">
                                            No products found.
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* ORDERS */}
                        {section === 'orders' && (
                            <div className="admin-content">

                                <h2 className="admin-section-title">
                                    All Orders ({orders.length})
                                </h2>

                                <div className="admin-order-filters">

                                    <div className="admin-order-search">
                                        <span>⌕</span>

                                        <input
                                            type="text"
                                            placeholder="Search Order ID, Customer or Store..."
                                            value={orderSearch}
                                            onChange={(e) =>
                                                setOrderSearch(e.target.value)
                                            }
                                        />
                                    </div>

                                    <select
                                        className="admin-filter-select"
                                        value={orderStatusFilter}
                                        onChange={(e) =>
                                            setOrderStatusFilter(e.target.value)
                                        }
                                    >
                                        <option value="all">All Orders</option>
                                        <option value="pending">Pending</option>
                                        <option value="processing">Processing</option>
                                        <option value="shipped">Shipped</option>
                                        <option value="delivered">Delivered</option>
                                        <option value="cancelled">Cancelled</option>
                                    </select>

                                    <button
                                        className="admin-reset-btn"
                                        onClick={() => {
                                            setOrderSearch('')
                                            setOrderStatusFilter('all')
                                        }}
                                    >
                                        Reset
                                    </button>

                                </div>

                                <p className="admin-filter-result">
                                    Showing {filteredOrders.length} of {orders.length} orders
                                </p>

                                <div className="admin-table-wrap">

                                    <table>
                                        <thead>
                                            <tr>
                                                <th>Order ID</th>
                                                <th>Customer</th>
                                                <th>Seller / Store</th>
                                                <th>Items</th>
                                                <th>Total</th>
                                                <th>Status</th>
                                                <th>Date</th>
                                                <th>Details</th>
                                                <th>Update Status</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {filteredOrders.map((order) => (
                                                <tr key={order.id}>
                                                    <td>#{order.id}</td>

                                                    <td>
                                                        {order.account_customer_name ||
                                                            order.customer_name}
                                                    </td>

                                                    <td>
                                                        {order.store_name || 'Unknown'}
                                                    </td>

                                                    <td>{order.item_count}</td>

                                                    <td>
                                                        {money(order.total_amount)}
                                                    </td>

                                                    <td>
                                                        <span
                                                            className={`admin-status ${order.order_status}`}
                                                        >
                                                            {order.order_status}
                                                        </span>
                                                    </td>

                                                    <td>
                                                        {new Date(
                                                            order.created_at
                                                        ).toLocaleDateString()}
                                                    </td>

                                                    <td>
                                                        <button
                                                            className="admin-view-btn"
                                                            onClick={() =>
                                                                openOrderDetails(order)
                                                            }
                                                        >
                                                            View Details
                                                        </button>
                                                    </td>

                                                    <td>
                                                        <div className="admin-order-actions">

                                                            <select
                                                                className="admin-order-select"
                                                                value={
                                                                    orderStatusDrafts[order.id] ||
                                                                    order.order_status
                                                                }
                                                                onChange={(e) =>
                                                                    handleOrderStatusChange(
                                                                        order.id,
                                                                        e.target.value
                                                                    )
                                                                }
                                                                disabled={
                                                                    updatingOrderId === order.id
                                                                }
                                                            >
                                                                {ORDER_STATUSES.map(
                                                                    (status) => (
                                                                        <option
                                                                            key={status}
                                                                            value={status}
                                                                        >
                                                                            {status.charAt(0).toUpperCase() +
                                                                                status.slice(1)}
                                                                        </option>
                                                                    )
                                                                )}
                                                            </select>

                                                            <button
                                                                className="admin-action-btn"
                                                                onClick={() =>
                                                                    updateOrderStatus(order)
                                                                }
                                                                disabled={
                                                                    updatingOrderId === order.id ||
                                                                    orderStatusDrafts[order.id] ===
                                                                    order.order_status
                                                                }
                                                            >
                                                                {updatingOrderId === order.id
                                                                    ? 'Saving...'
                                                                    : 'Update'}
                                                            </button>

                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>

                                    {filteredOrders.length === 0 && (
                                        <p className="admin-empty">
                                            No matching orders found.
                                        </p>
                                    )}

                                </div>
                            </div>
                        )}

                        {/* REPORTS & ANALYTICS */}
                        {section === 'reports' && reports && (
                            <div className="admin-content">

                                <h2 className="admin-section-title">
                                    Reports & Analytics
                                </h2>

                                <div className="admin-stat-grid">

                                    <StatCard
                                        title="Total Sales"
                                        value={money(reports.summary?.total_sales)}
                                        icon="Rs"
                                    />

                                    <StatCard
                                        title="Delivered Orders"
                                        value={reports.summary?.total_delivered_orders}
                                        icon="✓"
                                    />

                                    <StatCard
                                        title="Average Order Value"
                                        value={money(reports.summary?.average_order_value)}
                                        icon="◫"
                                    />

                                    <StatCard
                                        title="Estimated Commission (3.2%)"
                                       value={money(reports.summary?.estimated_platform_commission)}
                                        icon="%"
                                    />

                                </div>

                                <div className="admin-report-grid">

                                    {/* MONTHLY SALES */}
                                    <div className="admin-report-card">
                                        <h3>Monthly Sales</h3>

                                        {(reports.monthlySales || []).length === 0 ? (
                                            <p className="admin-empty">
                                                No sales data available.
                                            </p>
                                        ) : (
                                            <div className="admin-chart">
                                                {reports.monthlySales.map((item, index) => {
                                                    const maxSales = Math.max(
                                                        ...reports.monthlySales.map(
                                                            (sale) => Number(sale.total_sales)
                                                        ),
                                                        1
                                                    )

                                                    return (
                                                        <div
                                                            className="admin-chart-item"
                                                            key={index}
                                                        >
                                                            <strong>
                                                                {money(item.total_sales)}
                                                            </strong>

                                                            <div className="admin-chart-bar-wrap">
                                                                <div
                                                                    className="admin-chart-bar"
                                                                    style={{
                                                                        height: `${Math.max(
                                                                            5,
                                                                            (Number(item.total_sales) /
                                                                                maxSales) * 160
                                                                        )}px`
                                                                    }}
                                                                />
                                                            </div>

                                                            <span>{item.month}</span>
                                                        </div>
                                                    )
                                                })}
                                            </div>
                                        )}
                                    </div>

                                    {/* ORDER ANALYTICS */}
                                   
<div className="admin-report-card">
    <h3>Orders by Status</h3>

    {reports.orderAnalytics ? (
        <>
            <div className="admin-report-status">
                <span>Total Orders</span>
                <strong>
                    {reports.orderAnalytics.total_orders || 0}
                </strong>
            </div>

            <div className="admin-report-status">
                <span>Pending</span>
                <strong>
                    {reports.orderAnalytics.pending_orders || 0}
                </strong>
            </div>

            <div className="admin-report-status">
                <span>Processing</span>
                <strong>
                    {reports.orderAnalytics.processing_orders || 0}
                </strong>
            </div>

            <div className="admin-report-status">
                <span>Shipped</span>
                <strong>
                    {reports.orderAnalytics.shipped_orders || 0}
                </strong>
            </div>

            <div className="admin-report-status">
                <span>Delivered</span>
                <strong>
                    {reports.orderAnalytics.delivered_orders || 0}
                </strong>
            </div>

            <div className="admin-report-status">
                <span>Cancelled</span>
                <strong>
                    {reports.orderAnalytics.cancelled_orders || 0}
                </strong>
            </div>
        </>
    ) : (
        <p className="admin-empty">No order analytics available.</p>
    )}
</div>

                                </div>

                                {/* TOP PRODUCTS */}
                                <div className="admin-report-card">
                                    <h3>Top Selling Products</h3>

                                    <div className="admin-table-wrap">
                                        <table>
                                            <thead>
                                                <tr>
                                                    <th>Product</th>
                                                    <th>Quantity Sold</th>
                                                    <th>Total Sales</th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                {(reports.topProducts || []).map((item, index) => (
                                                    <tr key={index}>
                                                        <td>{item.product_name}</td>
                                                       <td>{item.total_quantity_sold}</td>
                                                        <td>{money(item.total_sales)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>

                                        {(!reports.topProducts ||
                                            reports.topProducts.length === 0) && (
                                            <p className="admin-empty">
                                                No product sales found.
                                            </p>
                                        )}
                                    </div>
                                </div>

                                {/* TOP SELLERS */}
                                <div className="admin-report-card">
                                    <h3>Top Sellers</h3>

                                    <div className="admin-table-wrap">
                                        <table>
                                            <thead>
                                                <tr>
                                                    <th>Seller</th>
                                                    <th>Store</th>
                                                    <th>Total Sales</th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                {(reports.topSellers || []).map((item, index) => (
                                                    <tr key={index}>
                                                        <td>{item.seller_name}</td>
                                                        <td>{item.store_name}</td>
                                                        <td>{money(item.total_sales)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>

                                        {(!reports.topSellers ||
                                            reports.topSellers.length === 0) && (
                                            <p className="admin-empty">
                                                No seller sales found.
                                            </p>
                                        )}
                                    </div>
                                </div>

                            </div>
                        )}

                    </>
                )}

            </main>

            {/* ORDER DETAILS MODAL */}
            {selectedOrder && (
                <div
                    className="admin-modal-overlay"
                    onClick={closeOrderDetails}
                >
                    <div
                        className="admin-order-modal"
                        onClick={(e) => e.stopPropagation()}
                    >

                        <div className="admin-modal-header">
                            <div>
                                <h2>
                                    Order Details #{selectedOrder.id}
                                </h2>

                                <p>Complete order information</p>
                            </div>

                            <button
                                className="admin-modal-close"
                                onClick={closeOrderDetails}
                                aria-label="Close order details"
                            >
                                ×
                            </button>
                        </div>

                        <div className="admin-modal-body">

                            {detailsLoading ? (
                                <div className="admin-modal-loading">
                                    Loading order details...
                                </div>
                            ) : detailsError ? (
                                <div className="admin-error">
                                    {detailsError}
                                </div>
                            ) : orderDetails && (
                                <>

                                    <div className="admin-detail-section">
                                        <h3>Customer Information</h3>

                                        <div className="admin-detail-grid">

                                            <DetailItem
                                                label="Customer Name"
                                                value={
                                                    orderDetails.order?.account_customer_name ||
                                                    orderDetails.order?.customer_name
                                                }
                                            />

                                            <DetailItem
                                                label="Phone Number"
                                                value={
                                                    orderDetails.order?.customer_phone
                                                }
                                            />

                                            <DetailItem
                                                label="Delivery Address"
                                                value={
                                                    orderDetails.order?.customer_address
                                                }
                                            />

                                            <DetailItem
                                                label="Customer ID"
                                                value={
                                                    orderDetails.order?.customer_id
                                                }
                                            />

                                        </div>
                                    </div>

                                    <div className="admin-detail-section">
                                        <h3>Order Information</h3>

                                        <div className="admin-detail-grid">

                                            <DetailItem
                                                label="Order ID"
                                                value={`#${orderDetails.order?.id}`}
                                            />

                                            <DetailItem
                                                label="Seller Name"
                                                value={
                                                    orderDetails.order?.seller_name
                                                }
                                            />

                                            <DetailItem
                                                label="Store Name"
                                                value={
                                                    orderDetails.order?.store_name
                                                }
                                            />

                                            <DetailItem
                                                label="Order Date"
                                                value={formatDate(
                                                    orderDetails.order?.created_at
                                                )}
                                            />

                                            <DetailItem
                                                label="Order Status"
                                                value={
                                                    orderDetails.order?.order_status
                                                }
                                            />

                                        </div>
                                    </div>

                                    <div className="admin-detail-section">
                                        <h3>Ordered Products</h3>

                                        <div className="admin-table-wrap">
                                            <table className="admin-order-items-table">
                                                <thead>
                                                    <tr>
                                                        <th>Product</th>
                                                        <th>Qty</th>
                                                        <th>Unit Price</th>
                                                        <th>Subtotal</th>
                                                    </tr>
                                                </thead>

                                                <tbody>
                                                    {(orderDetails.items || []).map(
                                                        (item) => (
                                                            <tr key={item.id}>
                                                                <td>
                                                                    <strong>
                                                                        {item.product_name}
                                                                    </strong>
                                                                </td>

                                                                <td>{item.quantity}</td>

                                                                <td>
                                                                    {money(item.unit_price)}
                                                                </td>

                                                                <td>
                                                                    {money(
                                                                        Number(item.quantity) *
                                                                        Number(item.unit_price)
                                                                    )}
                                                                </td>
                                                            </tr>
                                                        )
                                                    )}
                                                </tbody>
                                            </table>

                                            {(!orderDetails.items ||
                                                orderDetails.items.length === 0) && (
                                                <p className="admin-empty">
                                                    No order items found.
                                                </p>
                                            )}
                                        </div>

                                        <div className="admin-order-total">
                                            <span>Order Total</span>

                                            <strong>
                                                {money(
                                                    orderDetails.order?.total_amount
                                                )}
                                            </strong>
                                        </div>
                                    </div>

                                </>
                            )}

                        </div>
                    </div>
                </div>
            )}

        </div>
    )
}

// DETAIL ITEM
function DetailItem({ label, value }) {
    return (
        <div className="admin-detail-item">
            <span>{label}</span>
            <strong>{value || '-'}</strong>
        </div>
    )
}

// STAT CARD
function StatCard({ title, value, icon }) {
    return (
        <div className="admin-stat-card">
            <div className="admin-stat-top">
                <span>{title}</span>
                <div>{icon}</div>
            </div>

            <strong>{value ?? 0}</strong>
        </div>
    )
}

// USER TABLE
function UserTable({ title, users, showStore }) {
    return (
        <div className="admin-content">

            <h2 className="admin-section-title">
                {title} ({users.length})
            </h2>

            <div className="admin-table-wrap">
                <table>
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Full Name</th>
                            <th>Email</th>
                            {showStore && <th>Store Name</th>}
                            <th>Joined Date</th>
                        </tr>
                    </thead>

                    <tbody>
                        {users.map((user) => (
                            <tr key={user.id}>
                                <td>#{user.id}</td>

                                <td>
                                    <strong>{user.full_name}</strong>
                                </td>

                                <td>{user.email}</td>

                                {showStore && (
                                    <td>{user.store_name || '-'}</td>
                                )}

                                <td>
                                    {new Date(
                                        user.created_at
                                    ).toLocaleDateString()}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                {users.length === 0 && (
                    <p className="admin-empty">
                        No accounts found.
                    </p>
                )}
            </div>
        </div>
    )
}

export default AdminDashboard
