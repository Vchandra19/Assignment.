const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');

const app = express();
app.use(express.json());

// Connect to MongoDB
mongoose.connect('mongodb://localhost:27017/ecommerce', {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => console.log('MongoDB connected'))
  .catch(err => console.log(err));

// User Schema and Model
const UserSchema = new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    cart: [{
        productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
        quantity: { type: Number, default: 1 }
    }]
});
const User = mongoose.model('User', UserSchema);

// Product Schema and Model (for CRUD)
const ProductSchema = new mongoose.Schema({
    name: { type: String, required: true },
    price: { type: Number, required: true },
    category: { type: String, required: true }
});
const Product = mongoose.model('Product', ProductSchema);

const JWT_SECRET = 'your_jwt_secret_key'; // Use an environment variable in a real app

// Middleware to protect routes
const auth = (req, res, next) => {
    const token = req.header('x-auth-token');
    if (!token) {
        return res.status(401).json({ msg: 'No token, authorization denied' });
    }
    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        req.user = decoded.user;
        next();
    } catch (e) {
        res.status(401).json({ msg: 'Token is not valid' });
    }
};

// --- AUTHENTICATION APIS ---
app.post('/api/auth/register', async (req, res) => {
    const { username, password } = req.body;
    try {
        let user = await User.findOne({ username });
        if (user) {
            return res.status(400).json({ msg: 'User already exists' });
        }
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);
        user = new User({ username, password: hashedPassword });
        await user.save();
        const payload = { user: { id: user.id } };
        jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' }, (err, token) => {
            if (err) throw err;
            res.json({ token });
        });
    } catch (err) {
        res.status(500).send('Server error');
    }
});

app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;
    try {
        let user = await User.findOne({ username });
        if (!user) {
            return res.status(400).json({ msg: 'Invalid credentials' });
        }
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ msg: 'Invalid credentials' });
        }
        const payload = { user: { id: user.id } };
        jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' }, (err, token) => {
            if (err) throw err;
            res.json({ token });
        });
    } catch (err) {
        res.status(500).send('Server error');
    }
});

// --- ITEMS (CRUD) APIS ---
app.get('/api/products', async (req, res) => {
    try {
        const { category, minPrice, maxPrice } = req.query;
        let filters = {};
        if (category) filters.category = category;
        if (minPrice) filters.price = { ...filters.price, $gte: parseFloat(minPrice) };
        if (maxPrice) filters.price = { ...filters.price, $lte: parseFloat(maxPrice) };
        const products = await Product.find(filters);
        res.json(products);
    } catch (err) {
        res.status(500).send('Server error');
    }
});
// Add other CRUD endpoints for products (POST, PUT, DELETE)

// --- CART APIS ---
app.post('/api/cart/add', auth, async (req, res) => {
    const { productId, quantity } = req.body;
    try {
        const user = await User.findById(req.user.id);
        const itemIndex = user.cart.findIndex(item => item.productId.toString() === productId);
        if (itemIndex > -1) {
            user.cart[itemIndex].quantity += quantity || 1;
        } else {
            user.cart.push({ productId, quantity: quantity || 1 });
        }
        await user.save();
        res.json(user.cart);
    } catch (err) {
        res.status(500).send('Server error');
    }
});

app.post('/api/cart/remove', auth, async (req, res) => {
    const { productId } = req.body;
    try {
        const user = await User.findById(req.user.id);
        user.cart = user.cart.filter(item => item.productId.toString() !== productId);
        await user.save();
        res.json(user.cart);
    } catch (err) {
        res.status(500).send('Server error');
    }
});

app.get('/api/cart', auth, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).populate('cart.productId');
        res.json(user.cart);
    } catch (err) {
        res.status(500).send('Server error');
    }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log('Server started on port ${PORT}'));