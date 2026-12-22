
const express = require('express')
const cors = require('cors')
require('dotenv').config()

const db = require('./db')

const authRoutes = require('./routes/auth')
const productRoutes = require('./routes/products')
const orderRoutes = require('./routes/orders')
const reviewRoutes = require('./routes/reviews')
const adminRoutes = require('./routes/admin')

const app = express()

app.use(cors())
app.use(express.json())

app.use('/uploads', express.static('uploads'))

app.get('/debug', (req, res) => {
    res.send('DEBUG ROUTE WORKING!')
})

app.use('/api/auth', authRoutes)
app.use('/api/products', productRoutes)
app.use('/api/orders', orderRoutes)
app.use('/api/reviews', reviewRoutes)
app.use('/api/admin', adminRoutes)

app.get('/', (req, res) => {
    res.send('Welcome to Storevya API!')
})

const PORT = 5000

app.listen(PORT, () => {
    console.log(`Storevya Server running on port ${PORT}`)
})
