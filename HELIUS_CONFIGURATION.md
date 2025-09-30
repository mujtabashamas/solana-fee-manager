# 🔗 Helius RPC Configuration Guide

This project is configured to use **Helius RPC endpoints** to avoid rate limiting issues and improve performance when interacting with the Solana blockchain.

## 🚀 What is Helius?

Helius is a premium RPC provider that offers:
- **Higher rate limits** than public Solana RPC endpoints
- **Better performance** and reliability
- **Enhanced features** like webhooks and analytics
- **Dedicated support** for production applications

## 🔑 API Key Configuration

Your Helius API key is already configured: `REDACTED`

### 📁 Configuration Files

The API key is configured in multiple places for different use cases:

#### 1. **Anchor.toml** - Main Configuration
```toml
[provider.devnet]
url = "https://devnet.helius-rpc.com/?api-key=REDACTED"

[provider.mainnet-beta]
url = "https://mainnet.helius-rpc.com/?api-key=REDACTED"
```

#### 2. **config/rpc-config.ts** - Centralized Configuration
```typescript
export const HELIUS_API_KEY = "REDACTED";

export const RPC_ENDPOINTS = {
  devnet: `https://devnet.helius-rpc.com/?api-key=${HELIUS_API_KEY}`,
  mainnet: `https://mainnet.helius-rpc.com/?api-key=${HELIUS_API_KEY}`,
  localnet: "http://127.0.0.1:8899",
};
```

#### 3. **Test Files** - Direct Configuration
```javascript
const connection = new Connection("https://rpc-devnet.helius.xyz/?api-key=REDACTED", "confirmed");
```

## 🌐 Available Endpoints

### Devnet (Testing)
- **URL**: `https://devnet.helius-rpc.com/?api-key=REDACTED`
- **Use for**: Development, testing, and staging

### Mainnet (Production)
- **URL**: `https://mainnet.helius-rpc.com/?api-key=REDACTED`
- **Use for**: Production deployments and live applications

### Localnet (Local Development)
- **URL**: `http://127.0.0.1:8899`
- **Use for**: Local testing with `solana-test-validator`

## 🛠️ Usage Examples

### Using the Centralized Configuration

```typescript
import { createHeliusConnection, getRpcEndpoint } from './config/rpc-config';

// Create a connection for devnet
const connection = createHeliusConnection("devnet");

// Create a connection for mainnet
const connection = createHeliusConnection("mainnet");

// Get endpoint URL directly
const devnetUrl = getRpcEndpoint("devnet");
```

### In Test Files

```javascript
const { Connection } = require('@solana/web3.js');
const connection = new Connection("https://rpc-devnet.helius.xyz/?api-key=REDACTED", "confirmed");
```

### In Deployment Scripts

```typescript
import { createHeliusConnection } from '../config/rpc-config';

const connection = createHeliusConnection("mainnet");
const provider = new anchor.AnchorProvider(connection, wallet, {
  commitment: "confirmed",
});
```

## 📊 Benefits of Using Helius

### ✅ **Rate Limiting Protection**
- **Public RPC**: ~10-20 requests/second
- **Helius RPC**: 1000+ requests/second
- **No more "429 Too Many Requests" errors**

### ✅ **Better Performance**
- **Faster response times**
- **Higher reliability**
- **Better uptime**

### ✅ **Enhanced Features**
- **Webhook support** for real-time notifications
- **Analytics dashboard** for monitoring usage
- **Priority support** for issues

## 🔧 Configuration Management

### Environment Variables (Optional)

You can also use environment variables for the API key:

```bash
export HELIUS_API_KEY="REDACTED"
```

Then update `config/rpc-config.ts`:
```typescript
export const HELIUS_API_KEY = process.env.HELIUS_API_KEY || "REDACTED";
```

### Switching Between Networks

To switch between networks, update the cluster in `Anchor.toml`:

```toml
[provider]
cluster = "devnet"        # For testing
# cluster = "mainnet-beta" # For production
# cluster = "localnet"     # For local development
```

## 🚨 Important Notes

### 🔒 **Security**
- **Never commit API keys** to public repositories
- **Use environment variables** in production
- **Rotate API keys** regularly

### 💰 **Costs**
- **Helius offers free tiers** with generous limits
- **Monitor usage** in the Helius dashboard
- **Upgrade plans** available for high-volume applications

### 🔄 **Fallback Strategy**
- **Keep public RPC endpoints** as fallbacks
- **Implement retry logic** for failed requests
- **Monitor endpoint health**

## 📈 Monitoring and Analytics

### Helius Dashboard
1. Visit [Helius Dashboard](https://dashboard.helius.xyz)
2. Log in with your account
3. Monitor API usage and performance
4. Set up alerts for rate limits

### Usage Metrics
- **Request count** per endpoint
- **Response times** and latency
- **Error rates** and success rates
- **Rate limit usage**

## 🆘 Troubleshooting

### Common Issues

#### 1. **Rate Limit Exceeded**
```
Error: 429 Too Many Requests
```
**Solution**: You're using the public RPC. Switch to Helius endpoints.

#### 2. **Invalid API Key**
```
Error: Invalid API key
```
**Solution**: Verify the API key is correct in all configuration files.

#### 3. **Network Connection Issues**
```
Error: Connection refused
```
**Solution**: Check your internet connection and Helius service status.

### Debug Commands

```bash
# Test connection to Helius devnet
curl -X POST -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"getHealth"}' \
  https://devnet.helius-rpc.com/?api-key=REDACTED

# Test connection to Helius mainnet
curl -X POST -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"getHealth"}' \
  https://mainnet.helius-rpc.com/?api-key=REDACTED
```

## 🎯 Best Practices

### 1. **Use Appropriate Endpoints**
- **Devnet** for development and testing
- **Mainnet** for production deployments
- **Localnet** for local development

### 2. **Implement Error Handling**
```typescript
try {
  const connection = createHeliusConnection("devnet");
  // Your RPC calls here
} catch (error) {
  console.error("RPC Error:", error);
  // Implement fallback logic
}
```

### 3. **Monitor Usage**
- **Track API calls** in your application
- **Set up alerts** for unusual usage patterns
- **Optimize requests** to reduce costs

### 4. **Cache Results**
- **Cache frequently accessed data**
- **Use batch requests** when possible
- **Implement request deduplication**

## 🚀 Next Steps

1. **Test the configuration** with your existing scripts
2. **Monitor performance** improvements
3. **Set up monitoring** in the Helius dashboard
4. **Consider upgrading** to a paid plan for production use

---

**🎉 Your Solana Fee Manager is now configured with Helius RPC for optimal performance and reliability!**
