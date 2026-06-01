import express from 'express';
import cors from 'cors';
import { MongoClient, ObjectId } from 'mongodb';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const app = express();
const port = 3001;
const JWT_SECRET = 'your-super-secret-jwt-key-change-this-in-production';

app.use(cors());
app.use(express.json());

let db;

// Connect to MongoDB
MongoClient.connect('mongodb://localhost:27017/my_app')
  .then(client => {
    db = client.db();
    console.log('Server connected to MongoDB');
  })
  .catch(error => {
    console.error('Failed to connect to MongoDB:', error);
    process.exit(1);
  });

// Authentication endpoints

// Sign up
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { email, password, displayName } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    
    const users = db.collection('users');
    
    // Check if user exists
    const existingUser = await users.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }
    
    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);
    
    // Create user
    const newUser = {
      email,
      passwordHash,
      displayName: displayName || email,
      avatarUrl: null,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    const result = await users.insertOne(newUser);
    const user = { ...newUser, _id: result.insertedId.toString() };
    
    // Generate token
    const token = jwt.sign(
      { userId: user._id, email: user.email },
      JWT_SECRET,
      { expiresIn: '7d' }
    );
    
    // Remove passwordHash from response
    const { passwordHash: _, ...userWithoutPassword } = user;
    
    res.json({ user: userWithoutPassword, token });
  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ error: 'Signup failed' });
  }
});

// Sign in
app.post('/api/auth/signin', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }
    
    const users = db.collection('users');
    
    const user = await users.findOne({ email });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    // Generate token
    const token = jwt.sign(
      { userId: user._id, email: user.email },
      JWT_SECRET,
      { expiresIn: '7d' }
    );
    
    // Remove passwordHash from response
    const { passwordHash: _, ...userWithoutPassword } = user;
    
    res.json({ user: userWithoutPassword, token });
  } catch (error) {
    console.error('Signin error:', error);
    res.status(500).json({ error: 'Signin failed' });
  }
});

// AI Chat endpoint
app.post('/api/chat', async (req, res) => {
  try {
    const { messages } = req.body;
    
    // Simple AI response (replace with actual AI integration)
    const lastMessage = messages[messages.length - 1]?.content || '';
    const response = `I understand you're asking about: "${lastMessage}". This is a mock AI response. In production, you'd integrate with a real AI service like OpenAI or Claude.`;
    
    res.json({ response });
  } catch (error) {
    console.error('Chat error:', error);
    res.status(500).json({ error: 'Chat service error' });
  }
});

// Get user profile
app.get('/api/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const user = await db.collection('users').findOne({ _id: new ObjectId(userId) });
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const { passwordHash, ...userWithoutPassword } = user;
    res.json(userWithoutPassword);
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update user profile
app.put('/api/user/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const updates = req.body;
    
    delete updates.passwordHash; // Don't allow password updates through this endpoint
    
    const result = await db.collection('users').updateOne(
      { _id: new ObjectId(userId) },
      { $set: { ...updates, updatedAt: new Date() } }
    );
    
    if (result.matchedCount === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    res.json({ success: true });
  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Save analysis result
app.post('/api/analysis', async (req, res) => {
  try {
    const { userId, result } = req.body;
    
    const doc = {
      ...result,
      userId,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    const resultDoc = await db.collection('analysis_results').insertOne(doc);
    res.json({ id: resultDoc.insertedId.toString() });
  } catch (error) {
    console.error('Save analysis error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get analysis results
app.get('/api/analysis/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const results = await db.collection('analysis_results')
      .find({ userId })
      .sort({ createdAt: -1 })
      .toArray();
    
    res.json(results);
  } catch (error) {
    console.error('Get analysis error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete analysis result
app.delete('/api/analysis/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.collection('analysis_results').deleteOne({ _id: new ObjectId(id) });
    
    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'Analysis not found' });
    }
    
    res.json({ success: true });
  } catch (error) {
    console.error('Delete analysis error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Start server
if (require.main === module) {
  app.listen(port, () => {
    console.log(`Server running on http://localhost:${port}`);
  });
}

export { app, db };
