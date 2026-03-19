import { useAccount, useReadContract, useReadContracts } from 'wagmi';
import { CONTRACTS, ASSETS, formatAmount, formatHealthFactor, healthFactorColor, formatRate } from '../lib/config';
import { LENDING_POOL_ABI } from '../abis';
import './Portfolio.css';

function HealthGauge({ value }) {
  const color = healthFactorColor(value);
  const hf = value ? Number(value) / 1e18 : 0;
  const capped = Math.min(hf, 4);
  const pct = hf === 0 ? 0 : Math.min((capped / 4) * 100, 100);
  const status = hf === 0 ? '—' : hf >= 2 ? 'SAFE' : hf >= 1.5 ? 'MODERATE' : hf >= 1.1 ? 'AT RISK' : 'DANGER';
  const badgeClass = hf >= 2 ? 'badge-green' : hf >= 1.5 ? 'badge-yellow' : hf > 0 ? 'badge-red' : 'badge-muted';

  return (
    <div className="health-gauge">
      <div className="gauge-top">
        <div>
          <div className="gauge-label">Health Factor</div>
          <div className="gauge-value" style={{ color }}>
            {value ? formatHealthFactor(value) : '—'}
          </div>
        </div>
        <span className={`badge ${badgeClass}`}>{status}</span>
      </div>
      <div className="gauge-track">
        <div className="gauge-zones">
          <div className="gauge-zone zone-red" />
          <div className="gauge-zone zone-orange" />
          <div className="gauge-zone zone-yellow" />
          <div className="gauge-zone zone-green" />
        </div>
        {hf > 0 && (
          <div className="gauge-cursor" style={{ left: `${pct}%`, background: color }} />
        )}
      </div>
      <div className="gauge-labels">
        <span>0</span><span>1.0</span><span>1.5</span><span>2.0</span><span>4.0+</span>
      </div>
      {hf > 0 && hf < 1.5 && (
        <div className="gauge-warning">⚠ Your position is at risk of liquidation</div>
      )}
      {hf === 0 && value && (
        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 8 }}>
          No open borrow positions
        </div>
      )}
    </div>
  );
}

function PositionRow({ asset, address }) {
  const { data: deposited } = useReadContract({
    address: CONTRACTS.LENDING_POOL,
    abi: LENDING_POOL_ABI,
    functionName: 'userDeposits',
    args: [address, asset.address],
    query: { enabled: !!address, refetchInterval: 3000 },
  });

  const { data: borrowed } = useReadContract({
    address: CONTRACTS.LENDING_POOL,
    abi: LENDING_POOL_ABI,
    functionName: 'userBorrows',
    args: [address, asset.address],
    query: { enabled: !!address, refetchInterval: 3000 },
  });

  const { data: reserve } = useReadContract({
    address: CONTRACTS.LENDING_POOL,
    abi: LENDING_POOL_ABI,
    functionName: 'getReserveData',
    args: [asset.address],
    query: { refetchInterval: 3000 },
  });

  const aBalance = deposited ?? 0n;
  const debtBalance = borrowed ?? 0n;
  const hasPosition = aBalance > 0n || debtBalance > 0n;

  if (!hasPosition) return null;

  return (
    <div className="position-row animate-in">
      <div className="position-asset">
        <span style={{ color: asset.color, fontSize: '1.4rem' }}>{asset.icon}</span>
        <div>
          <div className="position-symbol">{asset.symbol}</div>
          <div className="position-name">{asset.name}</div>
        </div>
      </div>
      {aBalance > 0n ? (
        <div className="position-item deposit">
          <span className="position-type">Supplied</span>
          <span className="position-amount">{formatAmount(aBalance)} {asset.symbol}</span>
          <span className="position-apy text-green">+{formatRate(reserve?.currentLiquidityRate)}%</span>
        </div>
      ) : <div />}
      {debtBalance > 0n ? (
        <div className="position-item borrow">
          <span className="position-type">Borrowed</span>
          <span className="position-amount">{formatAmount(debtBalance)} {asset.symbol}</span>
          <span className="position-apy text-yellow">-{formatRate(reserve?.currentBorrowRate)}%</span>
        </div>
      ) : <div />}
    </div>
  );
}

function NoPositions({ address }) {
  const results = useReadContracts({
    contracts: ASSETS.flatMap(a => ([
      {
        address: CONTRACTS.LENDING_POOL,
        abi: LENDING_POOL_ABI,
        functionName: 'userDeposits',
        args: [address, a.address],
      },
      {
        address: CONTRACTS.LENDING_POOL,
        abi: LENDING_POOL_ABI,
        functionName: 'userBorrows',
        args: [address, a.address],
      },
    ])),
    query: { enabled: !!address, refetchInterval: 3000 },
  });

  const hasAny = results.data?.some(r => r.result > 0n);
  if (hasAny) return null;

  return (
    <div className="text-muted" style={{ fontSize: '0.85rem', padding: '20px 0', textAlign: 'center' }}>
      No open positions — visit <strong style={{ color: 'var(--accent)' }}>Markets</strong> to supply or borrow
    </div>
  );
}

export default function Portfolio() {
  const { address, isConnected } = useAccount();

  const { data: accountData, isLoading } = useReadContract({
    address: CONTRACTS.LENDING_POOL,
    abi: LENDING_POOL_ABI,
    functionName: 'getUserAccountData',
    args: [address],
    query: { enabled: !!address, refetchInterval: 3000 },
  });

  const totalCollateral = accountData?.[0];
  const totalDebt = accountData?.[1];
  const healthFactor = accountData?.[2];

  const formatUSDValue = (raw) => {
    if (!raw && raw !== 0n) return '$—';
    const num = Number(raw) / 1e18;
    return `$${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  return (
    <div className="portfolio-page">
      <div className="page-header">
        <div className="hero-label">PORTFOLIO</div>
        <h2 className="page-title">Your Positions</h2>
      </div>

      {!isConnected ? (
        <div className="not-connected-full">
          <div className="nc-icon">◈</div>
          <div className="nc-text">Connect your wallet to view your positions</div>
        </div>
      ) : (
        <div className="portfolio-layout">
          <div className="portfolio-top">
            <div className="card account-summary">
              <div className="section-label" style={{ marginBottom: 16 }}>ACCOUNT OVERVIEW</div>
              <div className="summary-grid">
                <div className="summary-item">
                  <span className="stat-label">Total Collateral</span>
                  <span className="summary-value">
                    {isLoading
                      ? <span className="skeleton" style={{ width: 120, height: 24, display: 'inline-block' }} />
                      : formatUSDValue(totalCollateral)}
                  </span>
                </div>
                <div className="summary-item">
                  <span className="stat-label">Total Debt</span>
                  <span className="summary-value text-red">
                    {isLoading
                      ? <span className="skeleton" style={{ width: 100, height: 24, display: 'inline-block' }} />
                      : formatUSDValue(totalDebt)}
                  </span>
                </div>
                <div className="summary-item">
                  <span className="stat-label">Health Factor</span>
                  <span className="summary-value text-green">
                    {isLoading
                      ? <span className="skeleton" style={{ width: 100, height: 24, display: 'inline-block' }} />
                      : healthFactor ? formatHealthFactor(healthFactor) : '—'}
                  </span>
                </div>
              </div>
            </div>
            <div className="card">
              <HealthGauge value={healthFactor} />
            </div>
          </div>

          <div className="card positions-card">
            <div className="section-label" style={{ marginBottom: 20 }}>OPEN POSITIONS</div>
            <div className="positions-list">
              {ASSETS.map(asset => (
                <PositionRow key={asset.address} asset={asset} address={address} />
              ))}
            </div>
            <NoPositions address={address} />
          </div>

          <div className="card wallet-card">
            <div className="section-label" style={{ marginBottom: 12 }}>CONNECTED WALLET</div>
            <div className="wallet-address mono">{address}</div>
            <div style={{ display: 'flex', gap: 10, marginTop: 12, flexWrap: 'wrap' }}>
              <a href={`https://sepolia.etherscan.io/address/${address}`}
                target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
                View on Etherscan ↗
              </a>
              <a href={`https://sepolia.etherscan.io/address/${CONTRACTS.LENDING_POOL}`}
                target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm">
                LendingPool Contract ↗
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}