
const express = require('express')
const jwt = require('jsonwebtoken')
const db = require('../db')
const upload = require('../middleware/upload')

const router = express.Router()

const JWT_SECRET =
    process.env.JWT_SECRET || 'storevya_dev_secret_change_this'

// Verify login
const verifyToken = (req, res, next) => {
    const authHeader = req.headers.authorization

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            message: 'Access denied. Please login first.'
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

// Seller-only access
const requireSeller = (req, res, next) => {
    if (req.user.role !== 'seller') {
        return res.status(403).json({
            message: 'Only sellers can manage products.'
        })
    }

    next()
}

// MARKETPLACE: All sellers' active products
router.get('/marketplace', (req, res) => {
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
        JOIN users u ON p.seller_id = u.id
        WHERE p.status = 'active'
        AND p.stock_quantity > 0
        AND u.role = 'seller'
        ORDER BY p.created_at DESC
    `

    db.query(sql, (err, results) => {
        if (err) {
            console.error('Marketplace error:', err)

            return res.status(500).json({
                message: 'Failed to retrieve marketplace products.'
            })
        }

        res.json({
            products: results
        })
    })
})

// Public products from one seller's store
router.get('/public/:sellerId', (req, res) => {
    const sellerId = Number(req.params.sellerId)

    if (!Number.isInteger(sellerId) || sellerId <= 0) {
        return res.status(400).json({
            message: 'Invalid seller ID.'
        })
    }

    const sql = `
        SELECT
            id,
            seller_id,
            product_name,
            description,
            price,
            category,
            image,
            stock_quantity,
            status
        FROM products
        WHERE seller_id = ?
        AND status = 'active'
        AND stock_quantity > 0
        ORDER BY created_at DESC
    `

    db.query(sql, [sellerId], (err, results) => {
        if (err) {
            console.error('Public product error:', err)

            return res.status(500).json({
                message: 'Failed to retrieve public products.'
            })
        }

        res.json({
            products: results
        })
    })
})

// Seller's own products
router.get('/', verifyToken, requireSeller, (req, res) => {
    const sql = `
        SELECT *
        FROM products
        WHERE seller_id = ?
        ORDER BY created_at DESC
    `

    db.query(sql, [req.user.id], (err, results) => {
        if (err) {
            console.error('Product fetching error:', err)

            return res.status(500).json({
                message: 'Failed to retrieve products.'
            })
        }

        res.json({
            products: results
        })
    })
})

// Add product
router.post(
    '/',
    verifyToken,
    requireSeller,
    upload.single('image'),
    (req, res) => {
        const {
            product_name,
            description,
            price,
            category,
            stock_quantity
        } = req.body

        if (
            typeof product_name !== 'string' ||
            !product_name.trim() ||
            typeof category !== 'string' ||
            !category.trim() ||
            price === undefined ||
            price === null ||
            stock_quantity === undefined ||
            stock_quantity === null
        ) {
            return res.status(400).json({
                message: 'Please fill all required fields.'
            })
        }

        const productPrice = Number(price)
        const stock = Number(stock_quantity)

        if (!Number.isFinite(productPrice) || productPrice <= 0) {
            return res.status(400).json({
                message: 'Please enter a valid product price.'
            })
        }

        if (!Number.isInteger(stock) || stock < 0) {
            return res.status(400).json({
                message: 'Invalid stock quantity.'
            })
        }

        const sql = `
            INSERT INTO products
            (seller_id, product_name, description, price,
             category, image, stock_quantity)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `

        db.query(
            sql,
            [
                req.user.id,
                product_name.trim(),
                description || '',
                productPrice,
                category.trim(),
                req.file ? req.file.filename : null,
                stock
            ],
            (err, result) => {
                if (err) {
                    console.error('Product creation error:', err)

                    return res.status(500).json({
                        message: 'Failed to create product.'
                    })
                }

                res.status(201).json({
                    message: 'Product added successfully!',
                    productId: result.insertId
                })
            }
        )
    }
)

// Update product
router.put(
    '/:id',
    verifyToken,
    requireSeller,
    upload.single('image'),
    (req, res) => {
        const {
            product_name,
            description,
            price,
            category,
            stock_quantity
        } = req.body

        const productPrice = Number(price)
        const stock = Number(stock_quantity)
        const productId = Number(req.params.id)

        if (
            !Number.isInteger(productId) ||
            productId <= 0 ||
            typeof product_name !== 'string' ||
            !product_name.trim() ||
            typeof category !== 'string' ||
            !category.trim() ||
            !Number.isFinite(productPrice) ||
            productPrice <= 0 ||
            !Number.isInteger(stock) ||
            stock < 0
        ) {
            return res.status(400).json({
                message: 'Please provide valid product details.'
            })
        }

        const sql = `
            UPDATE products
            SET product_name = ?,
                description = ?,
                price = ?,
                category = ?,
                stock_quantity = ?,
                image = COALESCE(?, image)
            WHERE id = ? AND seller_id = ?
        `

        db.query(
            sql,
            [
                product_name.trim(),
                description || '',
                productPrice,
                category.trim(),
                stock,
                req.file ? req.file.filename : null,
                productId,
                req.user.id
            ],
            (err, result) => {
                if (err) {
                    console.error(err)

                    return res.status(500).json({
                        message: 'Update failed.'
                    })
                }

                if (result.affectedRows === 0) {
                    return res.status(404).json({
                        message: 'Product not found.'
                    })
                }

                res.json({
                    message: 'Product updated successfully!'
                })
            }
        )
    }
)

// Delete product
router.delete(
    '/:id',
    verifyToken,
    requireSeller,
    (req, res) => {
        const productId = Number(req.params.id)

        if (!Number.isInteger(productId) || productId <= 0) {
            return res.status(400).json({
                message: 'Invalid product ID.'
            })
        }

        const sql = `
            DELETE FROM products
            WHERE id = ? AND seller_id = ?
        `

        db.query(sql, [productId, req.user.id], (err, result) => {
            if (err) {
                console.error(err)

                return res.status(500).json({
                    message: 'Delete failed.'
                })
            }

            if (result.affectedRows === 0) {
                return res.status(404).json({
                    message: 'Product not found.'
                })
            }

            res.json({
                message: 'Product deleted successfully!'
            })
        })
    }
)

// Update product status
router.patch(
    '/:id/status',
    verifyToken,
    requireSeller,
    (req, res) => {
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
            WHERE id = ? AND seller_id = ?
        `

        db.query(
            sql,
            [status, productId, req.user.id],
            (err, result) => {
                if (err) {
                    console.error(err)

                    return res.status(500).json({
                        message: 'Status update failed.'
                    })
                }

                if (result.affectedRows === 0) {
                    return res.status(404).json({
                        message: 'Product not found.'
                    })
                }

                res.json({
                    message: 'Product status updated successfully!'
                })
            }
        )
    }
)

// TOP SELLING PRODUCTS - Seller Analytics
router.get(
    '/analytics/top-selling',
    verifyToken,
    requireSeller,
    (req, res) => {
        const sql = `
            SELECT
                oi.product_id,
                oi.product_name,
                SUM(oi.quantity) AS total_sold,
                SUM(oi.quantity * oi.unit_price) AS total_revenue
            FROM order_items oi
            INNER JOIN orders o
                ON oi.order_id = o.id
            WHERE o.seller_id = ?
            AND o.order_status = 'completed'
            GROUP BY oi.product_id, oi.product_name
            ORDER BY total_sold DESC, total_revenue DESC
            LIMIT 5
        `

        db.query(sql, [req.user.id], (err, results) => {
            if (err) {
                console.error('Top selling products error:', err)

                return res.status(500).json({
                    message: 'Failed to retrieve top selling products.'
                })
            }

            res.json({
                products: results
            })
        })
    }
)

module.exports = router
