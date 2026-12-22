
const express = require('express')
const router = express.Router()
const db = require('../db')
const jwt = require('jsonwebtoken')

const JWT_SECRET =
    process.env.JWT_SECRET || 'storevya_dev_secret_change_this'

const query = (connection, sql, values = []) => {
    return new Promise((resolve, reject) => {
        connection.query(sql, values, (err, results) => {
            if (err) reject(err)
            else resolve(results)
        })
    })
}

const verifyToken = (req, res, next) => {
    const token = req.headers.authorization?.split(' ')[1]

    if (!token) {
        return res.status(401).json({
            message: 'Login required'
        })
    }

    try {
        req.user = jwt.verify(token, JWT_SECRET)
        next()
    } catch (error) {
        return res.status(401).json({
            message: 'Invalid token'
        })
    }
}

const requireCustomerAccess = (req, res, next) => {
    if (req.user.role !== 'customer') {
        return res.status(403).json({
            message: 'Customer access required'
        })
    }

    next()
}

const requireSeller = (req, res, next) => {
    if (req.user.role !== 'seller') {
        return res.status(403).json({
            message: 'Seller access required'
        })
    }

    next()
}

const beginTransaction = (connection) => {
    return new Promise((resolve, reject) => {
        connection.beginTransaction((err) => {
            if (err) reject(err)
            else resolve()
        })
    })
}

const commitTransaction = (connection) => {
    return new Promise((resolve, reject) => {
        connection.commit((err) => {
            if (err) reject(err)
            else resolve()
        })
    })
}

const rollbackTransaction = (connection) => {
    return new Promise((resolve) => {
        connection.rollback(() => resolve())
    })
}

// Seller orders
router.get('/', verifyToken, requireSeller, async (req, res) => {
    try {
        const connection = await new Promise((resolve, reject) => {
            db.getConnection((err, conn) => {
                if (err) reject(err)
                else resolve(conn)
            })
        })

        try {
            const orders = await query(
                connection,
                `SELECT *
                 FROM orders
                 WHERE seller_id = ?
                 ORDER BY created_at DESC`,
                [req.user.id]
            )

            res.json({ orders })
        } finally {
            connection.release()
        }
    } catch (error) {
        console.error(error)
        res.status(500).json({
            message: 'Failed to fetch orders'
        })
    }
})

// Customer order history
router.get(
    '/my-orders',
    verifyToken,
    requireCustomerAccess,
    async (req, res) => {
        try {
            const connection = await new Promise((resolve, reject) => {
                db.getConnection((err, conn) => {
                    if (err) reject(err)
                    else resolve(conn)
                })
            })

            try {
                const orders = await query(
                    connection,
                    `SELECT o.*, u.store_name
                     FROM orders o
                     LEFT JOIN users u ON o.seller_id = u.id
                     WHERE o.customer_id = ?
                     ORDER BY o.created_at DESC`,
                    [req.user.id]
                )

                if (orders.length === 0) {
                    return res.json({ orders: [] })
                }

                const orderIds = orders.map(order => order.id)

                const items = await query(
                    connection,
                    `SELECT order_id, product_id, product_name,
                            quantity, unit_price
                     FROM order_items
                     WHERE order_id IN (?)`,
                    [orderIds]
                )

                const ordersWithItems = orders.map(order => ({
                    ...order,
                    items: items.filter(
                        item => item.order_id === order.id
                    )
                }))

                res.json({ orders: ordersWithItems })
            } finally {
                connection.release()
            }
        } catch (error) {
            console.error(error)
            res.status(500).json({
                message: 'Failed to fetch your orders'
            })
        }
    }
)

// Place an order - Customer account required
router.post(
    '/',
    verifyToken,
    requireCustomerAccess,
    async (req, res) => {
        const {
            customer_name,
            customer_phone,
            customer_address,
            items
        } = req.body

        if (
            typeof customer_name !== 'string' ||
            !customer_name.trim() ||
            typeof customer_phone !== 'string' ||
            !customer_phone.trim() ||
            typeof customer_address !== 'string' ||
            !customer_address.trim() ||
            !Array.isArray(items) ||
            items.length === 0 ||
            items.length > 50
        ) {
            return res.status(400).json({
                message: 'Please provide valid order details'
            })
        }

        const quantities = new Map()

        for (const item of items) {
            const productId = Number(item.product_id ?? item.id)
            const quantity = Number(item.quantity)

            if (
                !Number.isInteger(productId) ||
                productId <= 0 ||
                !Number.isInteger(quantity) ||
                quantity <= 0
            ) {
                return res.status(400).json({
                    message: 'Invalid product or quantity'
                })
            }

            quantities.set(
                productId,
                (quantities.get(productId) || 0) + quantity
            )
        }

        let connection

        try {
            connection = await new Promise((resolve, reject) => {
                db.getConnection((err, conn) => {
                    if (err) reject(err)
                    else resolve(conn)
                })
            })

            await beginTransaction(connection)

            const productIds = [...quantities.keys()]

            const products = await query(
                connection,
                `SELECT id, seller_id, product_name, price, stock_quantity
                 FROM products
                 WHERE id IN (?)
                 AND status = 'active'
                 FOR UPDATE`,
                [productIds]
            )

            if (products.length !== productIds.length) {
                const error = new Error(
                    'One or more products are unavailable'
                )
                error.status = 400
                throw error
            }

            const sellerGroups = new Map()

            for (const product of products) {
                const quantity = quantities.get(product.id)

                if (Number(product.stock_quantity) < quantity) {
                    const error = new Error(
                        `Insufficient stock for ${product.product_name}`
                    )
                    error.status = 409
                    throw error
                }

                const sellerId = Number(product.seller_id)

                if (!sellerGroups.has(sellerId)) {
                    sellerGroups.set(sellerId, [])
                }

                sellerGroups.get(sellerId).push({
                    ...product,
                    quantity,
                    price: Number(product.price)
                })
            }

            const createdOrders = []

            for (const [sellerId, sellerProducts] of sellerGroups) {
                const totalAmount = sellerProducts.reduce(
                    (total, product) =>
                        total + product.price * product.quantity,
                    0
                )

                const orderResult = await query(
                    connection,
                    `INSERT INTO orders
                     (seller_id, customer_id, customer_name,
                      customer_phone, customer_address, total_amount)
                     VALUES (?, ?, ?, ?, ?, ?)`,
                    [
                        sellerId,
                        req.user.id,
                        customer_name.trim(),
                        customer_phone.trim(),
                        customer_address.trim(),
                        totalAmount.toFixed(2)
                    ]
                )

                const orderId = orderResult.insertId

                for (const product of sellerProducts) {
                    await query(
                        connection,
                        `INSERT INTO order_items
                         (order_id, product_id, product_name,
                          quantity, unit_price)
                         VALUES (?, ?, ?, ?, ?)`,
                        [
                            orderId,
                            product.id,
                            product.product_name,
                            product.quantity,
                            product.price
                        ]
                    )

                    await query(
                        connection,
                        `UPDATE products
                         SET stock_quantity = stock_quantity - ?
                         WHERE id = ? AND stock_quantity >= ?`,
                        [
                            product.quantity,
                            product.id,
                            product.quantity
                        ]
                    )
                }

                createdOrders.push({
                    order_id: orderId,
                    seller_id: sellerId,
                    total_amount: totalAmount.toFixed(2)
                })
            }

            await commitTransaction(connection)

            res.status(201).json({
                message: 'Order placed successfully!',
                orders: createdOrders,
                order_ids: createdOrders.map(order => order.order_id),
                order_id: createdOrders.length === 1
                    ? createdOrders[0].order_id
                    : null,
                total_amount: createdOrders.reduce(
                    (total, order) =>
                        total + Number(order.total_amount),
                    0
                ).toFixed(2)
            })

        } catch (error) {
            if (connection) {
                await rollbackTransaction(connection)
            }

            console.error(error)

            res.status(error.status || 500).json({
                message: error.message || 'Order failed'
            })
        } finally {
            if (connection) {
                connection.release()
            }
        }
    }
)

// Track an order using order ID and phone number
router.post('/track', async (req, res) => {
    const orderId = Number(req.body.order_id)
    const phone = req.body.customer_phone

    if (
        !Number.isInteger(orderId) ||
        orderId <= 0 ||
        typeof phone !== 'string' ||
        !phone.trim()
    ) {
        return res.status(400).json({
            message: 'Please enter a valid Order ID and phone number.'
        })
    }

    try {
        const connection = await new Promise((resolve, reject) => {
            db.getConnection((err, conn) => {
                if (err) reject(err)
                else resolve(conn)
            })
        })

        try {
            const orders = await query(
                connection,
                `SELECT id, total_amount, order_status, created_at
                 FROM orders
                 WHERE id = ? AND customer_phone = ?`,
                [orderId, phone.trim()]
            )

            if (orders.length === 0) {
                return res.status(404).json({
                    message: 'Order not found. Please check your details.'
                })
            }

            const orderItems = await query(
                connection,
                `SELECT product_name, quantity, unit_price
                 FROM order_items
                 WHERE order_id = ?`,
                [orderId]
            )

            res.json({
                message: 'Order found successfully!',
                order: orders[0],
                items: orderItems
            })
        } finally {
            connection.release()
        }
    } catch (error) {
        console.error(error)
        res.status(500).json({
            message: 'Failed to track order.'
        })
    }
})

// Update seller order status
router.patch(
    '/:id/status',
    verifyToken,
    requireSeller,
    async (req, res) => {
        const orderId = Number(req.params.id)
        const { status } = req.body

        const validStatuses = [
            'pending',
            'processing',
            'shipped',
            'delivered',
            'completed',
            'cancelled'
        ]

        if (
            !Number.isInteger(orderId) ||
            orderId <= 0 ||
            !validStatuses.includes(status)
        ) {
            return res.status(400).json({
                message: 'Invalid order ID or status'
            })
        }

        try {
            const connection = await new Promise((resolve, reject) => {
                db.getConnection((err, conn) => {
                    if (err) reject(err)
                    else resolve(conn)
                })
            })

            try {
                const rows = await query(
                    connection,
                    `SELECT order_status
                     FROM orders
                     WHERE id = ? AND seller_id = ?`,
                    [orderId, req.user.id]
                )

                if (rows.length === 0) {
                    return res.status(404).json({
                        message: 'Order not found'
                    })
                }

                if (rows[0].order_status === 'cancelled') {
                    return res.status(400).json({
                        message: 'Cancelled orders cannot be changed'
                    })
                }

                await query(
                    connection,
                    `UPDATE orders
                     SET order_status = ?
                     WHERE id = ? AND seller_id = ?`,
                    [status, orderId, req.user.id]
                )

                res.json({
                    message: 'Order status updated successfully!'
                })
            } finally {
                connection.release()
            }
        } catch (error) {
            console.error(error)
            res.status(500).json({
                message: 'Failed to update order status'
            })
        }
    }
)

module.exports = router
