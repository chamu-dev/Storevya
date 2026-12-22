
const express = require('express')
const jwt = require('jsonwebtoken')
const db = require('../db')

const router = express.Router()

const JWT_SECRET =
    process.env.JWT_SECRET || 'storevya_dev_secret_change_this'

const allowedOrderStatuses = [
    'pending',
    'processing',
    'shipped',
    'delivered',
    'cancelled'
]

// Verify token
const verifyToken = (req, res, next) => {
    const authHeader = req.headers.authorization

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            message: 'Please login first.'
        })
    }

    try {
        req.user = jwt.verify(
            authHeader.split(' ')[1],
            JWT_SECRET
        )
        next()
    } catch (error) {
        return res.status(401).json({
            message: 'Invalid or expired token.'
        })
    }
}

// Admin-only access
const requireAdmin = (req, res, next) => {
    if (req.user.role !== 'admin') {
        return res.status(403).json({
            message: 'Admin access only.'
        })
    }

    next()
}

router.use(verifyToken, requireAdmin)

// OVERVIEW
router.get('/overview', async (req, res) => {
    try {
        const query = (sql) =>
            new Promise((resolve, reject) => {
                db.query(sql, (err, results) => {
                    if (err) reject(err)
                    else resolve(results)
                })
            })

        const [users, products, orders, revenue] =
            await Promise.all([
                query(`
                    SELECT
                        COUNT(*) AS total_users,
                        SUM(role = 'customer') AS total_customers,
                        SUM(role = 'seller') AS total_sellers
                    FROM users
                `),

                query(`
                    SELECT COUNT(*) AS total_products
                    FROM products
                `),

                query(`
                    SELECT
                        COUNT(*) AS total_orders,
                        SUM(order_status = 'pending') AS pending_orders,
                        SUM(order_status = 'delivered') AS completed_orders
                    FROM orders
                `),

                query(`
                    SELECT COALESCE(SUM(total_amount), 0)
                    AS total_revenue
                    FROM orders
                    WHERE order_status = 'delivered'
                `)
            ])

        res.json({
            users: users[0],
            products: products[0],
            orders: orders[0],
            revenue: revenue[0]
        })
    } catch (error) {
        console.error('Admin overview error:', error)

        res.status(500).json({
            message: 'Failed to load dashboard overview.'
        })
    }
})

// CUSTOMERS AND SELLERS
router.get('/users', (req, res) => {
    const role = req.query.role

    if (!['customer', 'seller'].includes(role)) {
        return res.status(400).json({
            message: 'Invalid user role.'
        })
    }

    const sql = `
        SELECT
            id,
            full_name,
            email,
            store_name,
            role,
            created_at
        FROM users
        WHERE role = ?
        ORDER BY created_at DESC
    `

    db.query(sql, [role], (err, results) => {
        if (err) {
            console.error('Admin users error:', err)

            return res.status(500).json({
                message: 'Failed to load users.'
            })
        }

        res.json({ users: results })
    })
})

// ALL PRODUCTS
router.get('/products', (req, res) => {
    const sql = `
        SELECT
            p.id,
            p.seller_id,
            p.product_name,
            p.description,
            p.price,
            p.category,
            p.image,
            p.stock_quantity,
            p.status,
            p.created_at,
            u.full_name AS seller_name,
            u.store_name
        FROM products p
        LEFT JOIN users u ON p.seller_id = u.id
        ORDER BY p.created_at DESC
    `

    db.query(sql, (err, results) => {
        if (err) {
            console.error('Admin products error:', err)

            return res.status(500).json({
                message: 'Failed to load products.'
            })
        }

        res.json({ products: results })
    })
})

// ADMIN PRODUCT STATUS CONTROL
router.patch('/products/:id/status', (req, res) => {
    const productId = Number(req.params.id)
    const { status } = req.body

    if (
        !Number.isInteger(productId) ||
        productId <= 0 ||
        !['active', 'inactive'].includes(status)
    ) {
        return res.status(400).json({
            message: 'Invalid product ID or status.'
        })
    }

    const sql = `
        UPDATE products
        SET status = ?
        WHERE id = ?
    `

    db.query(sql, [status, productId], (err, result) => {
        if (err) {
            console.error('Admin product status error:', err)

            return res.status(500).json({
                message: 'Failed to update product status.'
            })
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Product not found.'
            })
        }

        res.json({
            message: 'Product status updated successfully.'
        })
    })
})

// ADMIN REPORTS & ANALYTICS
router.get('/reports', async (req, res) => {
    try {
        const query = (sql, params = []) =>
            new Promise((resolve, reject) => {
                db.query(sql, params, (err, results) => {
                    if (err) reject(err)
                    else resolve(results)
                })
            })

        const [
            summary,
            monthlySales,
            orderAnalytics,
            topProducts,
            topSellers
        ] = await Promise.all([

            // SALES SUMMARY
            query(`
                SELECT
                    COUNT(*) AS total_delivered_orders,
                    COALESCE(SUM(total_amount), 0) AS total_sales,
                    COALESCE(AVG(total_amount), 0) AS average_order_value,
                    COALESCE(SUM(total_amount) * 0.032, 0)
                    AS estimated_platform_commission
                FROM orders
                WHERE order_status = 'delivered'
            `),

            // LAST 6 MONTHS SALES
            query(`
                SELECT
                    DATE_FORMAT(created_at, '%Y-%m') AS month,
                    COUNT(*) AS total_orders,
                    COALESCE(SUM(total_amount), 0) AS total_sales
                FROM orders
                WHERE order_status = 'delivered'
                  AND created_at >= DATE_SUB(
                      CURDATE(), INTERVAL 5 MONTH
                  )
                GROUP BY DATE_FORMAT(created_at, '%Y-%m')
                ORDER BY month ASC
            `),

            // ORDER STATUS ANALYTICS
            query(`
                SELECT
                    COUNT(*) AS total_orders,
                    SUM(order_status = 'pending') AS pending_orders,
                    SUM(order_status = 'processing') AS processing_orders,
                    SUM(order_status = 'shipped') AS shipped_orders,
                    SUM(order_status = 'delivered') AS delivered_orders,
                    SUM(order_status = 'cancelled') AS cancelled_orders
                FROM orders
            `),

            // TOP 5 SELLING PRODUCTS
            query(`
                SELECT
                    oi.product_id,
                    oi.product_name,
                    SUM(oi.quantity) AS total_quantity_sold,
                    SUM(oi.quantity * oi.unit_price) AS total_sales
                FROM order_items oi
                INNER JOIN orders o
                    ON oi.order_id = o.id
                WHERE o.order_status = 'delivered'
                GROUP BY oi.product_id, oi.product_name
                ORDER BY total_quantity_sold DESC
                LIMIT 5
            `),

            // TOP 5 SELLERS
            query(`
                SELECT
                    u.id AS seller_id,
                    u.full_name AS seller_name,
                    u.store_name,
                    COUNT(o.id) AS total_orders,
                    COALESCE(SUM(o.total_amount), 0) AS total_sales
                FROM users u
                INNER JOIN orders o
                    ON u.id = o.seller_id
                WHERE u.role = 'seller'
                  AND o.order_status = 'delivered'
                GROUP BY u.id, u.full_name, u.store_name
                ORDER BY total_sales DESC
                LIMIT 5
            `)
        ])

        res.json({
            summary: summary[0],
            monthlySales,
            orderAnalytics: orderAnalytics[0],
            topProducts,
            topSellers
        })

    } catch (error) {
        console.error('Admin reports error:', error)

        res.status(500).json({
            message: 'Failed to load reports and analytics.'
        })
    }
})

// ALL ORDERS
router.get('/orders', (req, res) => {
    const sql = `
        SELECT
            o.id,
            o.seller_id,
            o.customer_id,
            o.customer_name,
            o.customer_phone,
            o.customer_address,
            o.total_amount,
            o.order_status,
            o.created_at,
            customer.full_name AS account_customer_name,
            seller.store_name,
            (
                SELECT COUNT(*)
                FROM order_items oi
                WHERE oi.order_id = o.id
            ) AS item_count
        FROM orders o
        LEFT JOIN users customer
            ON o.customer_id = customer.id
        LEFT JOIN users seller
            ON o.seller_id = seller.id
        ORDER BY o.created_at DESC
    `

    db.query(sql, (err, results) => {
        if (err) {
            console.error('Admin orders error:', err)

            return res.status(500).json({
                message: 'Failed to load orders.'
            })
        }

        res.json({ orders: results })
    })
})

// ADMIN ORDER STATUS UPDATE
router.patch('/orders/:id/status', (req, res) => {
    const orderId = Number(req.params.id)
    const { status } = req.body

    if (
        !Number.isInteger(orderId) ||
        orderId <= 0 ||
        !allowedOrderStatuses.includes(status)
    ) {
        return res.status(400).json({
            message: 'Invalid order ID or status.'
        })
    }

    // Check whether the order exists
    db.query(
        'SELECT id FROM orders WHERE id = ?',
        [orderId],
        (selectError, results) => {
            if (selectError) {
                console.error(
                    'Admin order lookup error:',
                    selectError
                )

                return res.status(500).json({
                    message: 'Failed to find order.'
                })
            }

            if (results.length === 0) {
                return res.status(404).json({
                    message: 'Order not found.'
                })
            }

            // Update order status
            db.query(
                `UPDATE orders
                 SET order_status = ?
                 WHERE id = ?`,
                [status, orderId],
                (updateError) => {
                    if (updateError) {
                        console.error(
                            'Admin order status error:',
                            updateError
                        )

                        return res.status(500).json({
                            message: 'Failed to update order status.'
                        })
                    }

                    res.json({
                        message: 'Order status updated successfully.',
                        order_id: orderId,
                        order_status: status
                    })
                }
            )
        }
    )
})
// ADMIN ORDER DETAILS
router.get('/orders/:id', (req, res) => {
    const orderId = Number(req.params.id)

    if (!Number.isInteger(orderId) || orderId <= 0) {
        return res.status(400).json({
            message: 'Invalid order ID.'
        })
    }

    const orderSql = `
        SELECT
            o.*,
            customer.full_name AS account_customer_name,
            seller.full_name AS seller_name,
            seller.store_name
        FROM orders o
        LEFT JOIN users customer
            ON o.customer_id = customer.id
        LEFT JOIN users seller
            ON o.seller_id = seller.id
        WHERE o.id = ?
    `

    db.query(orderSql, [orderId], (err, orders) => {
        if (err) {
            console.error('Order details error:', err)

            return res.status(500).json({
                message: 'Failed to load order details.'
            })
        }

        if (orders.length === 0) {
            return res.status(404).json({
                message: 'Order not found.'
            })
        }

        const itemsSql = `
            SELECT *
            FROM order_items
            WHERE order_id = ?
        `

        db.query(itemsSql, [orderId], (itemError, items) => {
            if (itemError) {
                console.error('Order items error:', itemError)

                return res.status(500).json({
                    message: 'Failed to load order items.'
                })
            }

            res.json({
                order: orders[0],
                items
            })
        })
    })
})



module.exports = router
