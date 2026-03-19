import { useAccount } from 'wagmi';
import { useReadContract } from 'wagmi';
import { Link } from 'react-router-dom';
import { CONTRACTS, ASSETS, formatAmount, formatRate } from '../lib/config';
import { LENDING_POOL_ABI } from '../abis';
import './Dashboard.css';

function MarketCard({ asset }) {
  const { data: reserveData, isLoading } = useReadContract({
    address: CONTRACTS.LENDING_POOL,
    abi: LENDING_POOL_ABI,
    functionName: 'getReserveData',
    args: [asset.address],
    query: { refetchInterval: 3000 },
  });

  const totalDeposits = reserveData?.totalDeposits;
  const totalBorrows = reserveData?.totalBorrows;
  const depositRate = reserveData?.currentLiquidityRate;
  const borrowRate = reserveData?.currentBorrowRate;

  const utilization =
    totalDeposits && totalBorrows && Number(totalDeposits) > 0
      ? (Number(totalBorrows) / Number(totalDeposits)) * 100
      : 0;

  const isActive = reserveData?.aToken &&
    reserveData.aToken !== '0x0000000000000000000000000000000000000000';

  const Skel = () => (
    <span className="skeleton" style={{ width: 72, height: 14, display: 'inline-block', borderRadius: 4 }} />
  );

  return (
    <div className="market-card animate-in">
      <div className="market-card-header">
        <div className="asset-icon" style={{ color: asset.color }}>{asset.icon}</div>
        <div>
          <div className="asset-symbol">{asset.symbol}</div>
          <div className="asset-name">{asset.name}</div>
        </div>
        <span className={`badge ${isActive ? 'badge-green' : 'badge-muted'}`}>
          {isLoading ? '...' : isActive ? 'ACTIVE' : 'INACTIVE'}
        </span>
      </div>

      <div className="market-stats">
        <div className="market-stat">
          <span className="mst-lbl">Total Supply</span>
          <span className="mst-val mono">{isLoading ? <Skel /> : formatAmount(totalDeposits)}</span>
        </div>
        <div className="market-stat">
          <span className="mst-lbl">Total Borrows</span>
          <span className="mst-val mono">{isLoading ? <Skel /> : formatAmount(totalBorrows)}</span>
        </div>
        <div className="market-stat">
          <span className="mst-lbl">Supply APY</span>
          <span className="mst-val text-green">{isLoading ? <Skel /> : `${formatRate(depositRate)}%`}</span>
        </div>
        <div className="market-stat">
          <span className="mst-lbl">Borrow APY</span>
          <span className="mst-val text-yellow">{isLoading ? <Skel /> : `${formatRate(borrowRate)}%`}</span>
        </div>
      </div>

      <div className="utilization-section">
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Utilization</span>
          <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
            {isLoading ? '...' : `${utilization.toFixed(1)}%`}
          </span>
        </div>
        <div className="health-bar-track">
          <div
            className="health-bar-fill"
            style={{
              width: `${Math.min(utilization, 100)}%`,
              background: utilization > 80 ? 'var(--red)' : utilization > 60 ? 'var(--yellow)' : 'var(--accent)',
            }}
          />
        </div>
      </div>

      <Link to="/markets" className="market-action-btn">
        Supply / Borrow →
      </Link>
    </div>
  );
}

export default function Dashboard() {
  const { isConnected } = useAccount();

  return (
    <div className="dashboard">
      <div className="dashboard-hero">
        <div className="hero-label">SEPOLIA TESTNET</div>
        <h1 className="hero-title">
          Decentralized<br />
          <span className="text-accent">Lending Protocol</span>
        </h1>
        <p className="hero-sub">
          Supply assets to earn yield. Borrow against your collateral.<br />
          Fully on-chain, non-custodial, permissionless.
        </p>
        {!isConnected && (
          <div className="cta-hint">↑ Connect your wallet to get started</div>
        )}
      </div>

      <div className="sec-hdr">
        <span className="sec-lbl">Live Markets</span>
        <div className="sec-line" />
      </div>

      <div className="markets-grid">
        {ASSETS.map(asset => (
          <MarketCard key={asset.address} asset={asset} />
        ))}
      </div>

      <div className="protocol-stats">
        <div className="proto-stat">
          <div className="proto-stat-icon">◈</div>
          <div className="proto-stat-label">Protocol</div>
          <div className="proto-stat-value">LendFi v1</div>
        </div>
        <div className="proto-stat">
          <div className="proto-stat-icon">⬡</div>
          <div className="proto-stat-label">Network</div>
          <div className="proto-stat-value">Sepolia</div>
        </div>
        <div className="proto-stat">
          <div className="proto-stat-icon">⊕</div>
          <div className="proto-stat-label">Markets</div>
          <div className="proto-stat-value">{ASSETS.length}</div>
        </div>
        <div className="proto-stat">
          <div className="proto-stat-icon">✓</div>
          <div className="proto-stat-label">Tests</div>
          <div className="proto-stat-value">39 / 39</div>
        </div>
      </div>

      <div className="sec-hdr" style={{ marginBottom: 14 }}>
        <span className="sec-lbl">Quick Start</span>
        <div className="sec-line" />
      </div>
      <div className="quick-grid">
        <Link to="/faucet" className="quick-card">
          <span className="quick-icon">⛽</span>
          <div className="quick-title">Faucet</div>
          <div className="quick-desc">Mint free USDC & WETH to test with</div>
        </Link>
        <Link to="/markets" className="quick-card">
          <span className="quick-icon">◈</span>
          <div className="quick-title">Supply</div>
          <div className="quick-desc">Deposit assets and earn yield</div>
        </Link>
        <Link to="/markets" className="quick-card">
          <span className="quick-icon">⬡</span>
          <div className="quick-title">Borrow</div>
          <div className="quick-desc">Borrow against your collateral</div>
        </Link>
        <Link to="/liquidate" className="quick-card">
          <span className="quick-icon">⚡</span>
          <div className="quick-title">Liquidate</div>
          <div className="quick-desc">Earn bonus by liquidating unhealthy positions</div>
        </Link>
      </div>
    </div>
  );
}