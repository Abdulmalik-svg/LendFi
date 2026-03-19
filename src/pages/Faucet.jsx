import { useState } from 'react';
import { useAccount, useWriteContract, useReadContract } from 'wagmi';
import { parseUnits } from 'viem';
import { CONTRACTS, ASSETS, formatAmount } from '../lib/config';
import { ERC20_ABI } from '../abis';
import { useToast } from '../components/ToastProvider';
import './Faucet.css';

const FAUCET_AMOUNTS = {
  USDC: '10000',
  WETH: '10',
};

function FaucetCard({ asset }) {
  const { address, isConnected } = useAccount();
  const { addToast } = useToast();
  const { writeContractAsync, isPending } = useWriteContract();
  const [minting, setMinting] = useState(false);

  const { data: balance, refetch } = useReadContract({
    address: asset.address,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: [address],
    query: { enabled: !!address },
  });

  const handleMint = async () => {
    if (!isConnected) {
      addToast('Connect your wallet first', 'error');
      return;
    }
    setMinting(true);
    try {
      addToast(`Minting ${FAUCET_AMOUNTS[asset.symbol]} ${asset.symbol}...`, 'pending');
      await writeContractAsync({
        address: asset.address,
        abi: ERC20_ABI,
        functionName: 'mint',
        args: [address, parseUnits(FAUCET_AMOUNTS[asset.symbol], asset.decimals)],
      });
      await refetch();
      addToast(`Successfully minted ${FAUCET_AMOUNTS[asset.symbol]} ${asset.symbol}!`, 'success');
    } catch (e) {
      addToast(e.shortMessage || `Failed to mint ${asset.symbol}`, 'error');
    } finally {
      setMinting(false);
    }
  };

  return (
    <div className="faucet-card animate-in">
      <div className="faucet-asset-header">
        <div className="asset-icon" style={{ color: asset.color }}>{asset.icon}</div>
        <div>
          <div className="faucet-symbol">{asset.symbol}</div>
          <div className="faucet-name">{asset.name}</div>
        </div>
        <span className="badge badge-accent">MOCK TOKEN</span>
      </div>

      <div className="faucet-amount-display">
        <div className="faucet-amount-label">You'll receive</div>
        <div className="faucet-amount-value">
          {FAUCET_AMOUNTS[asset.symbol]}
          <span className="faucet-amount-sym">{asset.symbol}</span>
        </div>
      </div>

      <div className="faucet-balance">
        <span className="stat-label">Your balance</span>
        <span className="mono" style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>
          {balance !== undefined ? `${formatAmount(balance)} ${asset.symbol}` : '—'}
        </span>
      </div>

      <div className="divider" />

      <div className="faucet-contract">
        <span className="stat-label">Contract</span>
        <a href={`https://sepolia.etherscan.io/address/${asset.address}`}
          target="_blank" rel="noreferrer"
          className="mono" style={{ fontSize: '0.78rem', color: 'var(--accent)' }}>
          {asset.address.slice(0, 10)}...{asset.address.slice(-6)} ↗
        </a>
      </div>

      <button
        className="btn btn-primary btn-lg"
        onClick={handleMint}
        disabled={minting || isPending || !isConnected}
        style={{ marginTop: 16 }}
      >
        {(minting || isPending) ? <span className="spinner" /> : '⛽'}
        Mint {FAUCET_AMOUNTS[asset.symbol]} {asset.symbol}
      </button>
    </div>
  );
}

export default function Faucet() {
  const { isConnected } = useAccount();

  return (
    <div className="faucet-page">
      <div className="page-header">
        <div className="hero-label">FAUCET</div>
        <h2 className="page-title">Test Token Faucet</h2>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: 8, maxWidth: 520 }}>
          Mint free mock tokens to test the protocol on Sepolia. No limits — mint as many times as you need.
        </p>
      </div>

      {!isConnected && (
        <div style={{
          background: 'var(--accent-dim)', border: '1px solid var(--border-active)',
          borderRadius: 'var(--radius-lg)', padding: '14px 20px', fontSize: '0.875rem',
          color: 'var(--accent)', marginBottom: 24, textAlign: 'center'
        }}>
          ↑ Connect your wallet to mint test tokens
        </div>
      )}

      <div className="faucet-grid">
        {ASSETS.map(asset => (
          <FaucetCard key={asset.address} asset={asset} />
        ))}
      </div>

      <div className="faucet-info-box">
        <div style={{ fontSize: '1.2rem', color: 'var(--accent)', flexShrink: 0, marginTop: 2 }}>ℹ</div>
        <div>
          <div style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 12 }}>How to test the protocol</div>
          <ol style={{ display: 'flex', flexDirection: 'column', gap: 6, paddingLeft: 20 }}>
            <li style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>Mint test USDC and WETH from this faucet</li>
            <li style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>Go to <strong style={{ color: 'var(--text-primary)' }}>Markets</strong> → Deposit some USDC or WETH as collateral</li>
            <li style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>Borrow against your collateral (up to the LTV limit)</li>
            <li style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>Monitor your <strong style={{ color: 'var(--text-primary)' }}>Health Factor</strong> in Portfolio</li>
            <li style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>Repay debt or add more collateral to stay healthy</li>
            <li style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>Test <strong style={{ color: 'var(--text-primary)' }}>Liquidations</strong> by borrowing near the LTV limit</li>
          </ol>
        </div>
      </div>

      <div className="sepolia-faucets">
        <div className="section-label" style={{ marginBottom: 12 }}>NEED SEPOLIA ETH FOR GAS?</div>
        <div className="faucets-grid">
          {[
            { name: 'Alchemy Faucet', url: 'https://sepoliafaucet.com', desc: 'Up to 0.5 ETH/day' },
            { name: 'Infura Faucet', url: 'https://www.infura.io/faucet/sepolia', desc: 'Free Sepolia ETH' },
            { name: 'Chainlink Faucet', url: 'https://faucets.chain.link/sepolia', desc: '0.1 ETH + LINK' },
            { name: 'Google Faucet', url: 'https://cloud.google.com/application/web3/faucet/ethereum/sepolia', desc: '0.05 ETH/day' },
          ].map(f => (
            <a key={f.name} href={f.url} target="_blank" rel="noreferrer" className="eth-faucet-link">
              <div className="efl-name">{f.name}</div>
              <div className="efl-desc">{f.desc}</div>
              <div className="efl-arrow">↗</div>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}