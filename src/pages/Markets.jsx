import { useState } from 'react';
import { useAccount, useReadContract, useWriteContract } from 'wagmi';
import { parseUnits, maxUint256 } from 'viem';
import { CONTRACTS, ASSETS, formatAmount, formatRate } from '../lib/config';
import { LENDING_POOL_ABI, ERC20_ABI } from '../abis';
import { useToast } from '../components/ToastProvider';
import './Markets.css';

const TABS = ['Deposit', 'Withdraw', 'Borrow', 'Repay'];

function AssetSelector({ selected, onChange }) {
  return (
    <div className="asset-selector">
      {ASSETS.map(asset => (
        <button
          key={asset.address}
          className={`asset-btn ${selected.address === asset.address ? 'active' : ''}`}
          onClick={() => onChange(asset)}
        >
          <span style={{ color: asset.color }}>{asset.icon}</span>
          {asset.symbol}
        </button>
      ))}
    </div>
  );
}

function ActionPanel({ asset, tab }) {
  const { address, isConnected } = useAccount();
  const { addToast } = useToast();
  const [amount, setAmount] = useState('');
  const { writeContractAsync, isPending } = useWriteContract();

  const { data: walletBalance, refetch: refetchWalletBal } = useReadContract({
    address: asset.address,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: [address],
    query: { enabled: !!address, refetchInterval: 3000 },
  });

  const { data: allowance, refetch: refetchAllowance } = useReadContract({
    address: asset.address,
    abi: ERC20_ABI,
    functionName: 'allowance',
    args: [address, CONTRACTS.LENDING_POOL],
    query: { enabled: !!address, refetchInterval: 3000 },
  });

  const { data: aTokenBalance, refetch: refetchDeposit } = useReadContract({
    address: CONTRACTS.LENDING_POOL,
    abi: LENDING_POOL_ABI,
    functionName: 'userDeposits',
    args: [address, asset.address],
    query: { enabled: !!address, refetchInterval: 3000 },
  });

  const { data: debtBalance, refetch: refetchBorrow } = useReadContract({
    address: CONTRACTS.LENDING_POOL,
    abi: LENDING_POOL_ABI,
    functionName: 'userBorrows',
    args: [address, asset.address],
    query: { enabled: !!address, refetchInterval: 3000 },
  });

  const { data: reserveData } = useReadContract({
    address: CONTRACTS.LENDING_POOL,
    abi: LENDING_POOL_ABI,
    functionName: 'getReserveData',
    args: [asset.address],
    query: { refetchInterval: 3000 },
  });

  const deposited = aTokenBalance ?? 0n;
  const borrowed = debtBalance ?? 0n;
  const availableLiquidity = reserveData
    ? reserveData.totalDeposits > reserveData.totalBorrows
      ? reserveData.totalDeposits - reserveData.totalBorrows
      : 0n
    : 0n;

  const parsedAmount =
    amount && !isNaN(Number(amount)) && Number(amount) > 0
      ? parseUnits(amount, asset.decimals)
      : 0n;

  const needsApproval =
    (tab === 'Deposit' || tab === 'Repay') &&
    parsedAmount > 0n &&
    allowance !== undefined &&
    allowance < parsedAmount;

  const setMax = () => {
    const vals = {
      Deposit: walletBalance,
      Withdraw: deposited,
      Borrow: availableLiquidity,
      Repay: borrowed,
    };
    const v = vals[tab];
    if (v !== undefined) setAmount(formatAmount(v, asset.decimals).replace(/,/g, ''));
  };

  const handleApprove = async () => {
    try {
      addToast(`Approving ${asset.symbol}...`, 'pending');
      const hash = await writeContractAsync({
        address: asset.address,
        abi: ERC20_ABI,
        functionName: 'approve',
        args: [CONTRACTS.LENDING_POOL, maxUint256],
      });
      addToast(`Approved! Tx: ${hash.slice(0, 10)}...`, 'success');
      await refetchAllowance();
    } catch (e) {
      addToast(e.shortMessage || e.message || 'Approval failed', 'error');
    }
  };

  const handleAction = async () => {
    if (!parsedAmount || parsedAmount === 0n) {
      addToast('Enter a valid amount', 'error');
      return;
    }
    const fnMap = { Deposit: 'deposit', Withdraw: 'withdraw', Borrow: 'borrow', Repay: 'repay' };
    try {
      addToast(`${tab} submitted...`, 'pending');
      const hash = await writeContractAsync({
        address: CONTRACTS.LENDING_POOL,
        abi: LENDING_POOL_ABI,
        functionName: fnMap[tab],
        args: [asset.address, parsedAmount],
      });
      addToast(`${tab} confirmed! Tx: ${hash.slice(0, 10)}...`, 'success');
      setAmount('');
      refetchWalletBal();
      refetchDeposit();
      refetchBorrow();
      refetchAllowance();
    } catch (e) {
      addToast(e.shortMessage || e.message || `${tab} failed`, 'error');
    }
  };

  const balanceLabel = () => {
    if (!isConnected) return 'Connect wallet to see balance';
    if (tab === 'Deposit') return `Wallet: ${formatAmount(walletBalance, asset.decimals)} ${asset.symbol}`;
    if (tab === 'Withdraw') return `Deposited: ${formatAmount(deposited, asset.decimals)} ${asset.symbol}`;
    if (tab === 'Borrow') return `Available: ${formatAmount(availableLiquidity, asset.decimals)} ${asset.symbol}`;
    if (tab === 'Repay') return `Debt: ${formatAmount(borrowed, asset.decimals)} ${asset.symbol}`;
  };

  const tabColor = {
    Deposit: 'var(--green)',
    Withdraw: 'var(--accent)',
    Borrow: 'var(--yellow)',
    Repay: 'var(--red)',
  }[tab];

  return (
    <div className="action-panel animate-in">
      <div className="action-rate-row">
        <div className="action-rate">
          <span className="stat-label">
            {tab === 'Deposit' || tab === 'Withdraw' ? 'Supply APY' : 'Borrow APY'}
          </span>
          <span className="rate-value" style={{ color: tab === 'Deposit' || tab === 'Withdraw' ? 'var(--green)' : 'var(--yellow)' }}>
            {tab === 'Deposit' || tab === 'Withdraw'
              ? `${formatRate(reserveData?.currentLiquidityRate)}%`
              : `${formatRate(reserveData?.currentBorrowRate)}%`}
          </span>
        </div>
        <div className="action-rate">
          <span className="stat-label">Liq. Threshold</span>
          <span className="rate-value">
            {reserveData?.liquidationThreshold
              ? `${(Number(reserveData.liquidationThreshold) / 1e18 * 100).toFixed(0)}%`
              : '—'}
          </span>
        </div>
        <div className="action-rate">
          <span className="stat-label">Liq. Bonus</span>
          <span className="rate-value">
            {reserveData?.liquidationBonus
              ? `${(Number(reserveData.liquidationBonus) / 1e18 * 100).toFixed(0)}%`
              : '—'}
          </span>
        </div>
      </div>

      <div className="input-group">
        <div className="input-label-row">
          <span className="stat-label">Amount</span>
          <button className="max-btn" onClick={setMax}>MAX</button>
        </div>
        <div className="amount-input-wrap">
          <input
            type="number"
            placeholder="0.00"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            min="0"
            step="any"
          />
          <span className="input-symbol">{asset.symbol}</span>
        </div>
        <div className="input-balance">{balanceLabel()}</div>
      </div>

      {!isConnected ? (
        <div className="not-connected">Connect wallet to continue</div>
      ) : needsApproval ? (
        <button className="btn btn-primary btn-lg" onClick={handleApprove} disabled={isPending}>
          {isPending ? <span className="spinner" /> : null}
          Approve {asset.symbol}
        </button>
      ) : (
        <button
          className="btn btn-lg"
          style={{ background: tabColor, color: 'var(--bg-0)' }}
          onClick={handleAction}
          disabled={isPending || !amount || Number(amount) <= 0}
        >
          {isPending ? <span className="spinner" /> : null}
          {tab} {asset.symbol}
        </button>
      )}

      <div style={{ textAlign: 'center', marginTop: 8 }}>
        <a href={`https://sepolia.etherscan.io/address/${CONTRACTS.LENDING_POOL}`}
          target="_blank" rel="noreferrer"
          style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textDecoration: 'none' }}>
          LendingPool on Etherscan ↗
        </a>
      </div>
    </div>
  );
}

function ReserveInfo({ asset }) {
  const { data: reserve } = useReadContract({
    address: CONTRACTS.LENDING_POOL,
    abi: LENDING_POOL_ABI,
    functionName: 'getReserveData',
    args: [asset.address],
    query: { refetchInterval: 3000 },
  });

  const utilization = reserve?.totalDeposits && Number(reserve.totalDeposits) > 0
    ? (Number(reserve.totalBorrows) / Number(reserve.totalDeposits)) * 100
    : 0;

  const isActive = reserve?.aToken &&
    reserve.aToken !== '0x0000000000000000000000000000000000000000';

  return (
    <div className="card">
      <div className="section-label" style={{ marginBottom: 16 }}>RESERVE INFO</div>
      <div className="reserve-asset-header">
        <span style={{ color: asset.color, fontSize: '2rem' }}>{asset.icon}</span>
        <div>
          <div style={{ fontWeight: 700, fontSize: '1.1rem' }}>{asset.symbol}</div>
          <div className="text-muted" style={{ fontSize: '0.8rem' }}>{asset.name}</div>
        </div>
        <span className={`badge ${isActive ? 'badge-green' : 'badge-muted'}`}>
          {isActive ? 'ACTIVE' : 'INACTIVE'}
        </span>
      </div>
      <div className="divider" />
      <div className="stat-row">
        <span className="stat-label">Total Supplied</span>
        <span className="stat-value">{formatAmount(reserve?.totalDeposits)} {asset.symbol}</span>
      </div>
      <div className="stat-row">
        <span className="stat-label">Total Borrowed</span>
        <span className="stat-value">{formatAmount(reserve?.totalBorrows)} {asset.symbol}</span>
      </div>
      <div className="stat-row">
        <span className="stat-label">Supply APY</span>
        <span className="stat-value text-green">{formatRate(reserve?.currentLiquidityRate)}%</span>
      </div>
      <div className="stat-row">
        <span className="stat-label">Borrow APY</span>
        <span className="stat-value text-yellow">{formatRate(reserve?.currentBorrowRate)}%</span>
      </div>
      <div className="stat-row">
        <span className="stat-label">Liq. Threshold</span>
        <span className="stat-value">
          {reserve?.liquidationThreshold
            ? `${(Number(reserve.liquidationThreshold) / 1e18 * 100).toFixed(0)}%`
            : '—'}
        </span>
      </div>
      <div className="stat-row">
        <span className="stat-label">Liq. Bonus</span>
        <span className="stat-value">
          {reserve?.liquidationBonus
            ? `${(Number(reserve.liquidationBonus) / 1e18 * 100).toFixed(0)}%`
            : '—'}
        </span>
      </div>
      <div style={{ marginTop: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <span className="stat-label">Utilization</span>
          <span className="mono" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            {utilization.toFixed(2)}%
          </span>
        </div>
        <div className="health-bar-track">
          <div className="health-bar-fill" style={{
            width: `${Math.min(utilization, 100)}%`,
            background: utilization > 80 ? 'var(--red)' : utilization > 60 ? 'var(--yellow)' : 'var(--accent)'
          }} />
        </div>
      </div>
      <div className="divider" />
      <div className="section-label" style={{ marginBottom: 8 }}>CONTRACTS</div>
      {[['aToken', reserve?.aToken], ['debtToken', reserve?.debtToken], ['Underlying', asset.address]].map(([label, addr]) => (
        <div className="address-row" key={label}>
          <span className="stat-label">{label}</span>
          <a href={`https://sepolia.etherscan.io/address/${addr}`} target="_blank" rel="noreferrer" className="address-link mono">
            {addr ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : '—'} ↗
          </a>
        </div>
      ))}
    </div>
  );
}

export default function Markets() {
  const [selectedAsset, setSelectedAsset] = useState(ASSETS[0]);
  const [activeTab, setActiveTab] = useState('Deposit');

  return (
    <div className="markets-page">
      <div className="page-header">
        <div className="hero-label">MARKETS</div>
        <h2 className="page-title">Supply & Borrow</h2>
      </div>
      <div className="markets-layout">
        <div className="markets-left">
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="section-label" style={{ marginBottom: 12 }}>SELECT ASSET</div>
            <AssetSelector selected={selectedAsset} onChange={setSelectedAsset} />
          </div>
          <div className="card">
            <div className="tab-bar" style={{ marginBottom: 20 }}>
              {TABS.map(t => (
                <button key={t} className={`tab-item ${activeTab === t ? 'active' : ''}`}
                  onClick={() => setActiveTab(t)}>{t}</button>
              ))}
            </div>
            <ActionPanel asset={selectedAsset} tab={activeTab} />
          </div>
        </div>
        <div className="markets-right">
          <ReserveInfo asset={selectedAsset} />
        </div>
      </div>
    </div>
  );
}