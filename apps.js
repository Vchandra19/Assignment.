import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Login from './components/Login';
import Products from './components/Products';
import Cart from './components/Cart';

const App = () => {
    const [token, setToken] = useState(localStorage.getItem('token'));
    const [page, setPage] = useState('login');
    const [cart, setCart] = useState([]);

    useEffect(() => {
        if (token) {
            setPage('products');
            fetchCart();
        }
    }, [token]);

    const handleLogin = (jwtToken) => {
        localStorage.setItem('token', jwtToken);
        setToken(jwtToken);
    };

    const fetchCart = async () => {
        try {
            const res = await axios.get('/api/cart', {
                headers: { 'x-auth-token': token }
            });
            setCart(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const addToCart = async (productId, quantity) => {
        try {
            const res = await axios.post('/api/cart/add', { productId, quantity }, {
                headers: { 'x-auth-token': token }
            });
            setCart(res.data);
            alert('Item added to cart!');
        } catch (err) {
            console.error(err);
        }
    };

    const removeFromCart = async (productId) => {
        try {
            const res = await axios.post('/api/cart/remove', { productId }, {
                headers: { 'x-auth-token': token }
            });
            setCart(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div>
            <h1>E-commerce App</h1>
            <nav>
                <button onClick={() => setPage('products')}>Products</button>
                <button onClick={() => setPage('cart')}>Cart ({cart.length})</button>
                {token && <button onClick={() => { setToken(null); localStorage.removeItem('token'); setPage('login'); }}>Logout</button>}
            </nav>
            {page === 'login' && <Login onLogin={handleLogin} />}
            {page === 'products' && <Products addToCart={addToCart} />}
            {page === 'cart' && <Cart cartItems={cart} removeFromCart={removeFromCart} />}
        </div>
    );
};

export default App;