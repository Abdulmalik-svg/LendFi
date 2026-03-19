export const CONTRACTS = {
    LENDING_POOL: '0x889738FfcDF6E6f163524bF292afd935f66B30D7',
    PRICE_ORACLE: '0x7861CdFB4137571e1f24dB7211DAb2842cfCdEcB',
    LIQUIDATION_BOT: '0xC1A43e3403A2011855f47B98D8E45CC73d82e902',
    USDC: '0x1DF7263c3B317DB5b3dD013bd3F0415769e89974',
    WETH: '0xa172fA7285AD21820B78F71364d171e7a394D66E',
  };
  
  export const ASSETS = [
    {
      symbol: 'USDC',
      name: 'USD Coin',
      address: CONTRACTS.USDC,
      decimals: 18,
      color: '#2775CA',
      icon: '◈',
    },
    {
      symbol: 'WETH',
      name: 'Wrapped Ether',
      address: CONTRACTS.WETH,
      decimals: 18,
      color: '#627EEA',
      icon: '⬡',
    },
  ];
  
  export const SEPOLIA_CHAIN_ID = 11155111;
  export const WAD = 1e18;
  
  export const formatRate = (rate) => {
    if (!rate) return '0.00';
    return ((Number(rate) / WAD) * 100).toFixed(2);
  };
  
  export const formatAmount = (value, decimals = 18) => {
    if (!value) return '0.00';
    const num = Number(value) / 10 ** decimals;
    if (num < 0.001) return num.toExponential(2);
    return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 6 });
  };
  
  export const formatHealthFactor = (hf) => {
    if (!hf) return '∞';
    const val = Number(hf) / 1e18;
    if (val >= 100) return '∞';
    return val.toFixed(2);
  };
  
  export const healthFactorColor = (hf) => {
    if (!hf) return '#4ade80';
    const val = Number(hf) / 1e18;
    if (val >= 2) return '#4ade80';
    if (val >= 1.5) return '#facc15';
    if (val >= 1.1) return '#fb923c';
    return '#f87171';
  };