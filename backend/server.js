
const express = require('express')
const cors = require('cors')
require('dotenv').config()

require('./db')

const authRoutes = require('./routes/auth')
const productRoutes = require('./routes/products')
const orderRoutes = require('./routes/orders')
const reviewRoutes = require('./routes/reviews')
const adminRoutes = require('./routes/admin')

const app = express()

// CORS Configuration
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173'
}))

// Request body limit
app.use(express.json({ limit: '1mb' }))

// Static uploads
app.use('/uploads', express.static('uploads'))

// API Routes
app.use('/api/auth', authRoutes)
app.use('/api/products', productRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/reviews', reviewRoutes)
app.use('/api/admin', adminRoutes)

// Home Route
app.get('/', (req, res) => {
    res.send('Welcome to Storevya API!')
})

// Central Error Handler
app.use((err, req, res, next) => {
    console.error('Server Error:', err.message)

    if (err.name === 'MulterError') {
        return res.status(400).json({
            message: 'File upload error. Please check the image size and format.'
        })
    }

    if (err.message === 'Only JPG, PNG and WEBP images are allowed!') {
        return res.status(400).json({
            message: err.message
        })
    }

    res.status(500).json({
        message: 'Something went wrong. Please try again later.'
    })
})

// Server Port
const PORT = process.env.PORT || 5000

app.listen(PORT, () => {
    console.log(`Storevya Server running on port ${PORT}`)
})
