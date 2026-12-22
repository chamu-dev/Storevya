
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

const getConnection = () => {
    return new Promise((resolve, reject) => {
        db.getConnection((err, connection) => {
            if (err) reject(err)
            else resolve(connection)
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

        if (!['customer', 'seller'].includes(req.user.role)) {
            return res.status(403).json({
                message: 'Customer access required'
            })
        }

        next()
    } catch (error) {
        return res.status(401).json({
            message: 'Invalid token'
        })
    }
}

// Get reviews and average rating for a product
router.get('/product/:productId', async (req, res) => {
    const productId = Number(req.params.productId)

    if (!Number.isInteger(productId) || productId <= 0) {
        return res.status(400).json({
            message: 'Invalid product ID'
        })
    }

    let connection

    try {
        connection = await getConnection()

        const summary = await query(
            connection,
            `SELECT
                COUNT(*) AS review_count,
                COALESCE(AVG(rating), 0) AS average_rating
             FROM reviews
             WHERE product_id = ?`,
            [productId]
        )

        const reviews = await query(
            connection,
            `SELECT id, customer_id, rating,
                    review_text, created_at
             FROM reviews
             WHERE product_id = ?
             ORDER BY created_at DESC`,
            [productId]
        )

        res.json({
            average_rating: Number(
                summary[0].average_rating
            ),
            review_count: Number(
                summary[0].review_count
            ),
            reviews
        })

    } catch (error) {
        console.error('Fetch reviews error:', error)

        res.status(500).json({
            message: 'Failed to fetch reviews'
        })
    } finally {
        if (connection) connection.release()
    }
})

// Submit a review
router.post('/', verifyToken, async (req, res) => {
    const productId = Number(req.body.product_id)
    const rating = Number(req.body.rating)
    const reviewText =
        typeof req.body.review_text === 'string'
            ? req.body.review_text.trim()
            : ''

    if (
        !Number.isInteger(productId) ||
        productId <= 0 ||
        !Number.isInteger(rating) ||
        rating < 1 ||
        rating > 5 ||
        reviewText.length > 2000
    ) {
        return res.status(400).json({
            message: 'Please provide a valid product, rating and review.'
        })
    }

    let connection

    try {
        connection = await getConnection()

        // Check whether this customer purchased
        // this product in a delivered order.
        const purchasedItems = await query(
            connection,
            `SELECT o.id
             FROM orders o
             INNER JOIN order_items oi
                ON o.id = oi.order_id
             WHERE o.customer_id = ?
               AND oi.product_id = ?
               AND o.order_status = 'delivered'
             LIMIT 1`,
            [req.user.id, productId]
        )

        if (purchasedItems.length === 0) {
            return res.status(403).json({
                message: 'You can review this product only after it has been delivered.'
            })
        }

        const orderId = purchasedItems[0].id

        await query(
            connection,
            `INSERT INTO reviews
                (product_id, customer_id, order_id,
                 rating, review_text)
             VALUES (?, ?, ?, ?, ?)`,
            [
                productId,
                req.user.id,
                orderId,
                rating,
                reviewText || null
            ]
        )

        res.status(201).json({
            message: 'Your review was submitted successfully!'
        })

    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'You have already reviewed this product.'
            })
        }

        console.error('Submit review error:', error)

        res.status(500).json({
            message: 'Failed to submit review'
        })
    } finally {
        if (connection) connection.release()
    }
})
// Get reviews submitted by logged-in customer
router.get('/my-reviews', verifyToken, async (req, res) => {
    if (req.user.role !== 'customer') {
        return res.status(403).json({
            message: 'Customer access required'
        })
    }

    let connection

    try {
        connection = await getConnection()

        const reviews = await query(
            connection,
            `SELECT
                r.id,
                r.product_id,
                r.rating,
                r.review_text,
                r.created_at,
                p.product_name
             FROM reviews r
             LEFT JOIN products p
                ON r.product_id = p.id
             WHERE r.customer_id = ?
             ORDER BY r.created_at DESC`,
            [req.user.id]
        )

        res.json({ reviews })

    } catch (error) {
        console.error('Fetch customer reviews error:', error)

        res.status(500).json({
            message: 'Failed to fetch your reviews'
        })
    } finally {
        if (connection) connection.release()
    }
})
module.exports = router
