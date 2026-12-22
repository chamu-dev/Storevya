
const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const db = require('../db')

const router = express.Router()

console.log('AUTH ROUTES FILE LOADED!')

router.get('/test', (req, res) => {
    res.send('Auth Routes Working!')
})

// User Registration
router.post('/register', async (req, res) => {
    try {
        const {
            full_name,
            email,
            password,
            store_name,
            role,
            language
        } = req.body

        // Required fields
        if (!full_name || !email || !password || !role || !language) {
            return res.status(400).json({
                message: 'All required fields must be provided'
            })
        }

        // Allow only customer and seller
        if (!['customer', 'seller'].includes(role)) {
            return res.status(400).json({
                message: 'Invalid account role'
            })
        }

        // Validate language
        if (!['en', 'si', 'ta'].includes(language)) {
            return res.status(400).json({
                message: 'Invalid language selection'
            })
        }

        // Store name required only for sellers
        if (role === 'seller' && !store_name?.trim()) {
            return res.status(400).json({
                message: 'Store name is required for seller accounts'
            })
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: 'Password must contain at least 8 characters'
            })
        }

        const normalizedEmail = email.trim().toLowerCase()

        const checkEmail = `
            SELECT id FROM users WHERE email = ?
        `

        db.query(checkEmail, [normalizedEmail], async (err, results) => {
            if (err) {
                console.error(err)
                return res.status(500).json({
                    message: 'Database error'
                })
            }

            if (results.length > 0) {
                return res.status(409).json({
                    message: 'Email already registered'
                })
            }

            try {
                const hashedPassword = await bcrypt.hash(password, 10)

                const sql = `
                    INSERT INTO users
                    (full_name, email, password, store_name, role, language)
                    VALUES (?, ?, ?, ?, ?, ?)
                `

                const finalStoreName =
                    role === 'seller' ? store_name.trim() : ''

                db.query(
                    sql,
                    [
                        full_name.trim(),
                        normalizedEmail,
                        hashedPassword,
                        finalStoreName,
                        role,
                        language
                    ],
                    (err, result) => {
                        if (err) {
                            console.error(err)
                            return res.status(500).json({
                                message: 'Registration failed'
                            })
                        }

                        res.status(201).json({
                            message: 'Account created successfully!',
                            userId: result.insertId
                        })
                    }
                )
            } catch (error) {
                console.error(error)
                res.status(500).json({
                    message: 'Password encryption failed'
                })
            }
        })

    } catch (error) {
        console.error(error)
        res.status(500).json({
            message: 'Server error'
        })
    }
})

// User Login
router.post('/login', (req, res) => {
    const { email, password } = req.body

    if (!email || !password) {
        return res.status(400).json({
            message: 'Email and password are required'
        })
    }

    const normalizedEmail = email.trim().toLowerCase()

    const sql = 'SELECT * FROM users WHERE email = ?'

    db.query(sql, [normalizedEmail], async (err, results) => {
        if (err) {
            console.error(err)
            return res.status(500).json({
                message: 'Database error'
            })
        }

        if (results.length === 0) {
            return res.status(401).json({
                message: 'Invalid email or password'
            })
        }

        try {
            const user = results[0]

            const isMatch = await bcrypt.compare(
                password,
                user.password
            )

            if (!isMatch) {
                return res.status(401).json({
                    message: 'Invalid email or password'
                })
            }

            const token = jwt.sign(
                {
                    id: user.id,
                    email: user.email,
                    role: user.role
                },
                process.env.JWT_SECRET || 'storevya_dev_secret_change_this',
                { expiresIn: '1d' }
            )

            res.json({
                message: 'Login successful!',
                token,
                user: {
                    id: user.id,
                    full_name: user.full_name,
                    email: user.email,
                    store_name: user.store_name,
                    role: user.role,
                    language: user.language || 'en'
                }
            })
        } catch (error) {
            console.error(error)
            res.status(500).json({
                message: 'Login failed'
            })
        }
    })
})



// JWT Authentication Middleware
const verifyToken = (req, res, next) => {
    const authHeader = req.headers.authorization

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            message: 'Authentication required'
        })
    }

    const token = authHeader.split(' ')[1]

    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET || 'storevya_dev_secret_change_this'
        )

        req.user = decoded
        next()
    } catch (error) {
        return res.status(401).json({
            message: 'Invalid or expired token'
        })
    }
}

// Update Customer / Seller Profile
router.put('/profile', verifyToken, (req, res) => {
    const { full_name, email, store_name } = req.body

    const normalizedName =
        typeof full_name === 'string' ? full_name.trim() : ''

    const normalizedEmail =
        typeof email === 'string' ? email.trim().toLowerCase() : ''

    const normalizedStore =
        typeof store_name === 'string' ? store_name.trim() : ''

    if (!normalizedName || !normalizedEmail) {
        return res.status(400).json({
            message: 'Name and email are required'
        })
    }

    if (req.user.role === 'seller' && !normalizedStore) {
        return res.status(400).json({
            message: 'Store name is required'
        })
    }

    if (!['customer', 'seller'].includes(req.user.role)) {
        return res.status(403).json({
            message: 'Profile update not allowed'
        })
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!emailPattern.test(normalizedEmail)) {
        return res.status(400).json({
            message: 'Please enter a valid email address'
        })
    }

    db.query(
        'SELECT id FROM users WHERE email = ? AND id != ?',
        [normalizedEmail, req.user.id],
        (err, results) => {
            if (err) {
                console.error(err)
                return res.status(500).json({
                    message: 'Database error'
                })
            }

            if (results.length > 0) {
                return res.status(409).json({
                    message: 'Email already registered'
                })
            }

            const sql = req.user.role === 'seller'
                ? `UPDATE users
                   SET full_name = ?, email = ?, store_name = ?
                   WHERE id = ? AND role = 'seller'`
                : `UPDATE users
                   SET full_name = ?, email = ?
                   WHERE id = ? AND role = 'customer'`

            const values = req.user.role === 'seller'
                ? [
                    normalizedName,
                    normalizedEmail,
                    normalizedStore,
                    req.user.id
                ]
                : [
                    normalizedName,
                    normalizedEmail,
                    req.user.id
                ]

            db.query(sql, values, (err, result) => {
                if (err) {
                    console.error(err)
                    return res.status(500).json({
                        message: 'Profile update failed'
                    })
                }

                if (result.affectedRows === 0) {
                    return res.status(404).json({
                        message: 'Account not found'
                    })
                }

                db.query(
                    `SELECT id, full_name, email,
                            store_name, role, language
                     FROM users WHERE id = ?`,
                    [req.user.id],
                    (err, rows) => {
                        if (err) {
                            console.error(err)
                            return res.status(500).json({
                                message: 'Could not retrieve updated profile'
                            })
                        }

                        res.json({
                            message: 'Profile updated successfully!',
                            user: rows[0]
                        })
                    }
                )
            })
        }
    )
})
// Change Password
router.put('/change-password', verifyToken, async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                message: 'Both passwords are required'
            })
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                message: 'New password must contain at least 8 characters'
            })
        }

        const sql = `
            SELECT password FROM users
            WHERE id = ?
        `

        db.query(sql, [req.user.id], async (err, results) => {
            if (err) {
                console.error(err)
                return res.status(500).json({
                    message: 'Database error'
                })
            }

            if (results.length === 0) {
                return res.status(404).json({
                    message: 'User not found'
                })
            }

            const isMatch = await bcrypt.compare(
                currentPassword,
                results[0].password
            )

            if (!isMatch) {
                return res.status(401).json({
                    message: 'Current password is incorrect'
                })
            }

            if (currentPassword === newPassword) {
                return res.status(400).json({
                    message: 'New password must be different'
                })
            }

            const hashedPassword = await bcrypt.hash(newPassword, 10)

            db.query(
                'UPDATE users SET password = ? WHERE id = ?',
                [hashedPassword, req.user.id],
                (err) => {
                    if (err) {
                        console.error(err)
                        return res.status(500).json({
                            message: 'Password update failed'
                        })
                    }

                    res.json({
                        message: 'Password changed successfully!'
                    })
                }
            )
        })
    } catch (error) {
        console.error(error)
        res.status(500).json({
            message: 'Server error'
        })
    }
})

// Export router (keep this at the very end)
module.exports = router

