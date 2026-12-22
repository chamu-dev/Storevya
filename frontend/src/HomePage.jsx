
import { useEffect, useMemo, useState } from 'react'
import './HomePage.css'

const API = 'http://localhost:5000'

const HERO_IMAGE =
  'https://media-01.creema.net/blog/parts/2001-9ef9d9f3a6654820430c56a049915640.jpg'

function HomePage({ onLogin, onRegister, onExplore }) {

  // SMOOTH SCROLL
  const scrollToSection = (sectionId) => {
    const section = document.getElementById(sectionId)

    if (section) {
      section.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      })

      window.history.replaceState(null, '', `#${sectionId}`)
    }
  }

  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  // FETCH MARKETPLACE PRODUCTS
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await fetch(`${API}/api/products/marketplace`)
        const data = await response.json()

        if (response.ok) {
          setProducts(
            Array.isArray(data) ? data : data.products || []
          )
        }
      } catch (error) {
        console.error('Homepage products error:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchProducts()
  }, [])

  // GET PRODUCT CATEGORIES
  const categories = useMemo(() => {
    return [
      ...new Set(
        products
          .map(product => product.category)
          .filter(Boolean)
      )
    ].slice(0, 6)
  }, [products])

  // FEATURED PRODUCTS
  const featuredProducts = useMemo(() => {
    const term = search.trim().toLowerCase()

    return products
      .filter(product =>
        product.product_name?.toLowerCase().includes(term) ||
        product.store_name?.toLowerCase().includes(term) ||
        product.category?.toLowerCase().includes(term)
      )
      .slice(0, 4)
  }, [products, search])

  // FORMAT PRICE
  const formatPrice = amount =>
    Number(amount || 0).toLocaleString('en-LK', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })

  // ACCOUNT ACTIONS
  const handleSellerRegister = () => {
    onRegister?.('seller')
  }

  const handleCustomerRegister = () => {
    onRegister?.('customer')
  }

  return (
    <div className="home-page">

      {/* NAVIGATION */}
      <header className="home-navbar">
        <div className="home-nav-container">

          <a
            href="#home"
            className="home-logo"
            onClick={(e) => {
              e.preventDefault()
              scrollToSection('home')
            }}
          >
            Storevya<span>.</span>
            <small>Small Businesses. One Big Marketplace.</small>
          </a>

          <nav className="home-nav-links">

            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault()
                scrollToSection('home')
              }}
            >
              Home
            </a>

            <a
              href="#categories"
              onClick={(e) => {
                e.preventDefault()
                scrollToSection('categories')
              }}
            >
              Categories
            </a>

            <a
              href="#products"
              onClick={(e) => {
                e.preventDefault()
                scrollToSection('products')
              }}
            >
              Products
            </a>

            <a
              href="#sellers"
              onClick={(e) => {
                e.preventDefault()
                scrollToSection('sellers')
              }}
            >
              For Sellers
            </a>

          </nav>

          <div className="home-nav-actions">

            <button
              className="home-login-btn"
              onClick={onLogin}
            >
              Login
            </button>

            <button
              className="home-register-btn"
              onClick={handleCustomerRegister}
            >
              Get Started
            </button>

          </div>

        </div>
      </header>


      {/* HERO SECTION */}
      <section className="home-hero" id="home">

        <div className="home-hero-container">

          <div className="home-hero-content">

            <span className="home-eyebrow">
              MADE WITH PASSION • SOLD WITH PURPOSE
            </span>

            <h1>
              Small Businesses.
              <span> One Big Marketplace.</span>
            </h1>

            <p>
              From homemade creations to growing small businesses,
              Storevya brings sellers and customers together in
              one simple online marketplace.
            </p>

            <div className="home-hero-buttons">

              <button
                className="home-primary-btn"
                onClick={onExplore}
              >
                Discover Products <span>→</span>
              </button>

              <button
                className="home-secondary-btn"
                onClick={handleSellerRegister}
              >
                Start Selling
              </button>

            </div>

            <div className="home-hero-note">
              <span>✦</span>
              A place where every small business gets a chance to grow.
            </div>

          </div>


          {/* HOMEMADE BUSINESS IMAGE */}
          <div className="home-hero-visual">

            <div className="home-visual-circle"></div>

            <div className="home-visual-card">

              <div className="home-visual-top">
                <span>✦</span>
                <small>STOREVYA</small>
              </div>

              <div className="home-visual-image-wrap">

                <img
                  src={HERO_IMAGE}
                  alt="Handmade and homemade products from small businesses"
                  className="home-visual-image"
                />

              </div>

              <h3>Made by You.</h3>

              <p>Discovered by Everyone.</p>

              <div className="home-visual-bottom">
                <span>CREATE</span>
                <span>SELL</span>
                <span>GROW</span>
              </div>

            </div>

            <div className="home-floating-label">
              <span>✦</span>
              Every small business matters.
            </div>

          </div>

        </div>
      </section>


      {/* TRUST STRIP */}
      <section className="home-trust-strip">

        <div>
          <strong>Homemade</strong>
          <span>Unique Creations</span>
        </div>

        <div>
          <strong>Small Businesses</strong>
          <span>Independent Sellers</span>
        </div>

        <div>
          <strong>One Platform</strong>
          <span>Endless Possibilities</span>
        </div>

      </section>


      {/* OUR PURPOSE */}
      <section className="home-section home-purpose-section">

        <div className="home-section-heading">

          <span>WHAT MAKES US DIFFERENT</span>

          <h2>Built for Small Businesses.</h2>

          <p>
            We believe every business deserves the opportunity
            to reach more customers.
          </p>

        </div>

        <div className="home-purpose-grid">

          <article className="home-category-card">

            <span className="home-category-number">01</span>

            <h3>Homemade Creations</h3>

            <p>
              Give homemade products and handmade creations
              a place to reach new customers.
            </p>

          </article>

          <article className="home-category-card">

            <span className="home-category-number">02</span>

            <h3>Growing Businesses</h3>

            <p>
              Help small business owners introduce their
              products to a wider audience.
            </p>

          </article>

          <article className="home-category-card">

            <span className="home-category-number">03</span>

            <h3>Your Own Digital Store</h3>

            <p>
              Create and manage your own online store
              without needing advanced technical knowledge.
            </p>

          </article>

        </div>

      </section>


      {/* CATEGORIES */}
      <section className="home-section" id="categories">

        <div className="home-section-heading">

          <span>EXPLORE THE MARKETPLACE</span>

          <h2>Discover Different Categories</h2>

          <p>
            Explore products from independent and growing sellers.
          </p>

        </div>

        <div className="home-category-grid">

          {categories.length > 0 ? (

            categories.map((category, index) => (

              <button
                className="home-category-card"
                key={category}
                onClick={onExplore}
              >

                <span className="home-category-number">
                  {String(index + 1).padStart(2, '0')}
                </span>

                <h3>{category}</h3>

                <span className="home-category-arrow">
                  ↗
                </span>

              </button>

            ))

          ) : (

            ['Fashion', 'Food & Homemade', 'Home & Living', 'Beauty'].map(
              (category, index) => (

                <button
                  className="home-category-card"
                  key={category}
                  onClick={onExplore}
                >

                  <span className="home-category-number">
                    {String(index + 1).padStart(2, '0')}
                  </span>

                  <h3>{category}</h3>

                  <span className="home-category-arrow">
                    ↗
                  </span>

                </button>

              )
            )

          )}

        </div>

      </section>


      {/* FEATURED PRODUCTS */}
      <section
        className="home-section home-products-section"
        id="products"
      >

        <div className="home-section-heading home-products-heading">

          <div>

            <span>HANDPICKED FOR YOU</span>

            <h2>Featured on Storevya</h2>

            <p>
              Discover unique products from homemade creators
              and growing small businesses.
            </p>

          </div>

          <button
            className="home-view-all"
            onClick={onExplore}
          >
            Explore All Products →
          </button>

        </div>


        {/* PRODUCT SEARCH */}
        <div className="home-product-search">

          <span>⌕</span>

          <input
            type="text"
            placeholder="Search products or stores..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          {search && (
            <button onClick={() => setSearch('')}>
              Clear
            </button>
          )}

        </div>


        {/* PRODUCT STATES */}
        {loading ? (

          <div className="home-product-message">
            Loading products...
          </div>

        ) : featuredProducts.length === 0 ? (

          <div className="home-product-message">

            <h3>No products available</h3>

            <p>
              New products will appear here when sellers list them.
            </p>

          </div>

        ) : (

          <div className="home-product-grid">

            {featuredProducts.map(product => (

              <article
                className="home-product-card"
                key={product.id}
              >

                <div className="home-product-image">

                  {product.image ? (

                    <img
                      src={`${API}/uploads/${product.image}`}
                      alt={product.product_name}
                      loading="lazy"
                    />

                  ) : (

                    <div className="home-product-placeholder">
                      ✦
                    </div>

                  )}

                </div>

                <div className="home-product-info">

                  <span className="home-product-store">
                    {product.store_name || 'Independent Store'}
                  </span>

                  <h3>{product.product_name}</h3>

                  <span className="home-product-category">
                    {product.category || 'General'}
                  </span>

                  <div className="home-product-bottom">

                    <strong>
                      Rs. {formatPrice(product.price)}
                    </strong>

                    <button onClick={onExplore}>
                      View Product →
                    </button>

                  </div>

                </div>

              </article>

            ))}

          </div>

        )}

      </section>


      {/* SELLER PROMOTION */}
      <section
        className="home-seller-section"
        id="sellers"
      >

        <div className="home-seller-content">

          <span>YOUR BUSINESS STARTS HERE</span>

          <h2>
            Have Something
            <br />
            Special to Sell?
          </h2>

          <p>
            Whether you make products at home or run a small
            business, Storevya gives you one place to create
            your digital store and connect with customers.
          </p>

          <button
            className="home-seller-btn"
            onClick={handleSellerRegister}
          >
            Create Your Store <span>→</span>
          </button>

        </div>

        <div className="home-seller-decoration">

          <div className="home-seller-icon">
            🏪
          </div>

          <span>YOUR BUSINESS.</span>

          <strong>YOUR DIGITAL STORE.</strong>

        </div>

      </section>


      {/* CUSTOMER PROMOTION */}
      <section className="home-customer-section">

        <div>

          <span>FOR CUSTOMERS</span>

          <h2>Discover Something Different.</h2>

          <p>
            Explore unique products and support independent
            businesses through one marketplace.
          </p>

        </div>

        <button
          className="home-primary-btn"
          onClick={onExplore}
        >
          Explore Storevya →
        </button>

      </section>


      {/* FOOTER */}
      <footer className="home-footer">

        <div className="home-footer-main">

          <div className="home-footer-brand">

            <h2>
              Storevya<span>.</span>
            </h2>

            <p>
              Small Businesses. One Big Marketplace.
            </p>

          </div>

          <div className="home-footer-links">

            <strong>Explore</strong>

            <a
              href="#home"
              onClick={(e) => {
                e.preventDefault()
                scrollToSection('home')
              }}
            >
              Home
            </a>

            <a
              href="#categories"
              onClick={(e) => {
                e.preventDefault()
                scrollToSection('categories')
              }}
            >
              Categories
            </a>

            <a
              href="#products"
              onClick={(e) => {
                e.preventDefault()
                scrollToSection('products')
              }}
            >
              Products
            </a>

          </div>

          <div className="home-footer-links">

            <strong>For Sellers</strong>

            <button onClick={handleSellerRegister}>
              Create Your Store
            </button>

            <button onClick={onLogin}>
              Seller Login
            </button>

          </div>

          <div className="home-footer-links">

            <strong>For Customers</strong>

            <button onClick={onExplore}>
              Discover Products
            </button>

            <button onClick={handleCustomerRegister}>
              Create Account
            </button>

          </div>

        </div>

        <div className="home-footer-bottom">

          <p>
            © {new Date().getFullYear()} Storevya. All rights reserved.
          </p>

          <span>
            Built to help small businesses grow.
          </span>

        </div>

      </footer>

    </div>
  )
}

export default HomePage
