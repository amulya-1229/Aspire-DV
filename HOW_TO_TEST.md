# How to Test the MongoDB Migration Yourself

## 🚀 Quick Start Guide

### Prerequisites
- MongoDB installed and running
- Node.js installed
- All dependencies installed (`npm install`)

### Step 1: Start All Services

```bash
# Terminal 1: Start MongoDB (if not already running)
mongod --dbpath "c:\Users\Amulya\Desktop\Aspire-DV\data"

# Terminal 2: Start Express Backend Server
npm run server

# Terminal 3: Start React Frontend
npm run dev
```

**Expected Results:**
- MongoDB: Running on `localhost:27017`
- Backend: Running on `http://localhost:3001`
- Frontend: Running on `http://localhost:8080`

---

## 🧪 Method 1: Browser Testing (Manual)

### Test Authentication Flow

**1. User Registration Test**
- Open browser: `http://localhost:8080`
- Navigate to `/auth` or click sign up
- **Test Data:** email: `test@example.com`, password: `password123`, display name: `Test User`
- **Expected:** Should redirect to dashboard, no 404 error

**2. User Login Test**
- Sign out if logged in
- Navigate to `/auth`
- **Test Data:** email: `test@example.com`, password: `password123`
- **Expected:** Should redirect to dashboard

**3. Invalid Login Test**
- Try login with wrong password
- **Expected:** Error message "Invalid credentials"

### Test Data Analysis Flow

**1. Upload CSV Data**
- On dashboard, click "Upload CSV"
- Create a simple CSV file with this content:
```csv
name,age,city
John,25,NYC
Jane,30,LA
Bob,35,Chicago
```
- **Expected:** Should see analysis dashboard with charts

**2. Test AI Chat**
- On analysis dashboard, find chat feature
- Send message: "What insights can you provide?"
- **Expected:** Should receive AI response

### Test User Profile

**1. Update Profile**
- Look for profile/settings section
- Update display name to "Updated User"
- **Expected:** Changes should save and persist

---

## 🔌 Method 2: API Testing (Manual with Postman/curl)

### Authentication API Tests

**1. User Registration**
```bash
curl -X POST http://localhost:3001/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{"email":"apitest@example.com","password":"password123","displayName":"API Test User"}'
```
**Expected:** 
```json
{"user":{"email":"apitest@example.com","displayName":"API Test User"},"token":"eyJ..."}
```

**2. User Login**
```bash
curl -X POST http://localhost:3001/api/auth/signin \
  -H "Content-Type: application/json" \
  -d '{"email":"apitest@example.com","password":"password123"}'
```
**Expected:** User object and JWT token

**3. Invalid Login Test**
```bash
curl -X POST http://localhost:3001/api/auth/signin \
  -H "Content-Type: application/json" \
  -d '{"email":"apitest@example.com","password":"wrongpassword"}'
```
**Expected:** 
```json
{"error":"Invalid credentials"}
```

### Data API Tests

**1. Save Analysis Result**
```bash
curl -X POST http://localhost:3001/api/analysis \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "YOUR_USER_ID_FROM_SIGNUP",
    "result": {
      "schema": {
        "rowCount": 3,
        "columns": [{"name":"name","type":"string","missing":0,"unique":3}],
        "numericalColumns": [],
        "categoricalColumns": ["name"],
        "temporalColumns": []
      },
      "kpis": [{
        "id":"kpi1","name":"Total Records","value":3,
        "formula":"COUNT(*)","importance":0.9,"meaning":"Total records",
        "recommendedChart":"bar","chartData":[],"category":"total"
      }],
      "rawData": [{"name":"John"},{"name":"Jane"},{"name":"Bob"}]
    }
  }'
```

**2. Get Analysis Results**
```bash
curl http://localhost:3001/api/analysis/YOUR_USER_ID
```

### Chat API Test

```bash
curl -X POST http://localhost:3001/api/chat \
  -H "Content-Type: application/json" \
  -d '{"messages":[{"role":"user","content":"Hello, how are you?"}]}'
```

---

## 🗄️ Method 3: Database Testing (Direct MongoDB)

### Connect to MongoDB

```bash
# Open MongoDB Shell
mongosh

# Switch to your database
use my_app
```

### Test User Data

**1. Verify User Creation**
```javascript
// List all users
db.users.find().pretty()

// Should show your created user with:
// - email, displayName, createdAt, updatedAt
// - Should NOT show passwordHash in queries (security)
```

**2. Verify Analysis Data**
```javascript
// List all analysis results
db.analysis_results.find().pretty()

// Should show analysis data with:
// - userId, schema, kpis, rawData, timestamps
```

**3. Test Data Relationships**
```javascript
// Find user's analysis results
db.users.findOne({email:"test@example.com"})
db.analysis_results.find({userId: "USER_ID_FROM_ABOVE"})
```

---

## 🤖 Method 4: Automated Testing (Run Test Suite)

### Run Unit Tests

```bash
# Run all tests
npm test

# Run specific test files
npm run test -- src/test/auth.test.ts
npm run test -- src/test/data.test.ts

# Run tests in watch mode (for development)
npm run test:watch

# Run with coverage
npm run test -- --coverage
```

### Expected Test Results

**Authentication Tests (11 tests):**
```
✓ AuthService > signUp > should successfully sign up a new user
✓ AuthService > signUp > should handle user already exists error
✓ AuthService > signUp > should handle network errors
✓ AuthService > signUp > should handle missing email or password
✓ AuthService > signIn > should successfully sign in an existing user
✓ AuthService > signIn > should handle invalid credentials
✓ AuthService > signIn > should handle network errors
✓ AuthService > verifyToken > should verify a valid JWT token
✓ AuthService > verifyToken > should return null for invalid token format
✓ AuthService > verifyToken > should return null for malformed token
✓ AuthService > verifyToken > should return null for empty token
```

**Data Service Tests (9 tests):**
```
✓ DataService > saveAnalysisResult > should successfully save an analysis result
✓ DataService > saveAnalysisResult > should handle database errors
✓ DataService > getAnalysisResults > should successfully get analysis results for a user
✓ DataService > getAnalysisResults > should handle empty results
✓ DataService > getAnalysisResults > should handle database errors
✓ DataService > deleteAnalysisResult > should successfully delete an analysis result
✓ DataService > deleteAnalysisResult > should return false when analysis result not found
✓ DataService > deleteAnalysisResult > should handle invalid ObjectId
✓ DataService > deleteAnalysisResult > should handle database errors
```

---

## 📋 Testing Checklist

### ✅ Pre-Testing Checklist

- [ ] MongoDB is running (`mongod`)
- [ ] Backend server is running (`npm run server`)
- [ ] Frontend is running (`npm run dev`)
- [ ] No port conflicts (27017, 3001, 8080)
- [ ] Environment variables are set in `.env`

### ✅ Browser Testing Checklist

- [ ] User registration works
- [ ] User login works
- [ ] Invalid login shows error
- [ ] Dashboard loads after login
- [ ] CSV upload works
- [ ] Analysis displays correctly
- [ ] AI chat responds
- [ ] Profile updates save
- [ ] Logout works

### ✅ API Testing Checklist

- [ ] POST /api/auth/signup - creates user
- [ ] POST /api/auth/signin - authenticates user
- [ ] POST /api/analysis - saves analysis
- [ ] GET /api/analysis/:userId - retrieves results
- [ ] POST /api/chat - AI responds
- [ ] GET /api/user/:userId - gets profile
- [ ] PUT /api/user/:userId - updates profile

### ✅ Database Testing Checklist

- [ ] Users stored in `users` collection
- [ ] Analysis stored in `analysis_results` collection
- [ ] Passwords are hashed (not plaintext)
- [ ] User relationships work correctly
- [ ] Data persists across server restarts

---

## 🔧 Troubleshooting Common Issues

### Issue: "Dashboard returns 404"
**Solution:** The `/dashboard` route was missing. It's now fixed in `App.tsx`.

### Issue: "Cannot connect to MongoDB"
**Solution:** 
1. Make sure MongoDB is running: `mongod --dbpath "c:\Users\Amulya\Desktop\Aspire-DV\data"`
2. Check port 27017 is not blocked
3. Verify MongoDB service is installed

### Issue: "Backend server won't start"
**Solution:**
1. Check if port 3001 is available
2. Verify all dependencies are installed: `npm install`
3. Check for syntax errors in server files

### Issue: "Frontend shows crypto errors"
**Solution:** This was fixed by moving JWT operations to backend only.

### Issue: "Tests fail with network errors"
**Solution:** Make sure backend server is running on port 3001 before running tests.

---

## 📊 Test Results Documentation

### How to Document Your Test Results

1. **Create a Test Results File:**
```bash
# Create your test results file
echo "# My Test Results" > MY_TEST_RESULTS.md
```

2. **Record Each Test:**
```markdown
## Browser Tests
- [x] User Registration - PASS
- [x] User Login - PASS
- [x] CSV Upload - PASS
- [ ] AI Chat - TODO

## API Tests
- [x] POST /api/auth/signup - PASS
- [x] POST /api/auth/signin - PASS
- [ ] POST /api/analysis - TODO
```

3. **Note Any Issues:**
```markdown
## Issues Found
- Issue: AI chat response is slow
- Resolution: Need to implement real AI service
```

---

## 🎯 Quick Test Commands

### One-Command Testing

```bash
# Test everything at once
npm test && echo "✅ Tests completed" && echo "🌐 Open http://localhost:8080 to test manually"

# Start all services for testing
npm run dev:full
```

### Test Specific Features

```bash
# Test authentication only
npm run test -- src/test/auth.test.ts && echo "✅ Auth tests passed"

# Test data operations only  
npm run test -- src/test/data.test.ts && echo "✅ Data tests passed"

# Quick browser test
echo "🌐 Open http://localhost:8080/auth and test signup/login"
```

---

## 📞 Getting Help

### If Tests Fail:

1. **Check Server Logs:** Look at backend terminal for errors
2. **Check Browser Console:** Open DevTools (F12) for frontend errors
3. **Check MongoDB:** Verify database is accessible
4. **Restart Services:** Stop and restart all servers

### Test Data Reset

```bash
# Clear test data from MongoDB
mongosh my_app --eval "db.users.deleteMany({}); db.analysis_results.deleteMany({})"

# Restart servers
npm run server
npm run dev
```

You now have everything you need to test the MongoDB migration yourself! Start with the browser testing, then try the API tests, and finally run the automated test suite.
