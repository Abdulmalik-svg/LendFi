import { useState } from 'react';
import { useAccount, useReadContract, useWriteContract } from 'wagmi';
import { parseUnits, isAddress, maxUint256 } from 'viem';
import { CONTRACTS, ASSETS, formatAmount, formatHealthFactor, healthFactorColor } from '../lib/config';
import { LENDING_POOL_ABI, ERC20_ABI } from '../abis';
import { useToast } from '../components/ToastProvider';
import './Liquidate.css';

function LiveHealthRow({ userAddr, onSelect }) {
  const { data: accountData, isLoading } = useReadContract({
    address: CONTRACTS.LENDING_POOL,
    abi: LENDING_POOL_ABI,
    functionName: 'getUserAccountData',
    args: [userAddr],
  });

  // getUserAccountData returns (totalCollateral, totalDebt, healthFactor)
  const hf = accountData?.[2];
  const hfColor = healthFactorColor(hf);
  const hfNum = hf ? Number(hf) / 1e18 : Infinity;
  const isLiquidatable = hfNum < 1.0 && hfNum > 0;

  return (
    <div
      className={`user-health-row ${isLiquidatable ? 'liquidatable' : ''}`}
      onClick={() => onSelect(userAddr)}
      style={{ cursor: 'pointer' }}
    >
      <div className="user-address mono">{userAddr.slice(0, 10)}...{userAddr.slice(-6)}</div>
      <div className="user-collateral mono">{isLoading ? '...' : formatAmount(accountData?.[0])}</div>
      <div className="user-debt mono">{isLoading ? '...' : formatAmount(accountData?.[1])}</div>
      <div className="user-hf mono" style={{ color: hfColor }}>
        {isLoading ? '...' : formatHealthFactor(hf)}
      </div>
      <div>
        {isLoading ? (
          <span className="badge badge-muted">LOADING</span>
        ) : isLiquidatable ? (
          <span className="badge badge-red">LIQUIDATABLE</span>
        ) : (
          <span className="badge badge-green">HEALTHY</span>
        )}
      </div>
    </div>
  );
}

function TargetPreview({ userAddr }) {
  const { data: accountData, isLoading } = useReadContract({
    address: CONTRACTS.LENDING_POOL,
    abi: LENDING_POOL_ABI,
    functionName: 'getUserAccountData',
    args: [userAddr],
    query: { enabled: isAddress(userAddr) },
  });

  if (!isAddress(userAddr)) return null;
  if (isLoading) return (
    <div className="user-preview">
      <span className="text-muted" style={{ fontSize: '0.8rem' }}>Loading...</span>
    </div>
  );

  // getUserAccountData returns (totalCollateral, totalDebt, healthFactor)
  const hf = accountData?.[2];
  const hfNum = hf ? Number(hf) / 1e18 : Infinity;
  const isLiquidatable = hfNum < 1.0 && hfNum > 0;

  return (
    <div className="user-preview">
      <div className="stat-row">
        <span className="stat-label">Health Factor</span>
        <span className="stat-value mono" style={{ color: healthFactorColor(hf) }}>
          {formatHealthFactor(hf)}
        </span>
      </div>
      <div className="stat-row">
        <span className="stat-label">Total Collateral</span>
        <span className="stat-value mono">{formatAmount(accountData?.[0])}</span>
      </div>
      <div className="stat-row">
        <span className="stat-label">Total Debt</span>
        <span className="stat-value mono">{formatAmount(accountData?.[1])}</span>
      </div>
      <div style={{ marginTop: 8 }}>
        {isLiquidatable
          ? <span className="badge badge-red">⚡ LIQUIDATABLE</span>
          : <span className="badge badge-green">✓ HEALTHY — Cannot Liquidate</span>}
      </div>
    </div>
  );
}

export default function Liquidate() {
  const { address, isConnected } = useAccount();
  const { addToast } = useToast();
  const { writeContractAsync, isPending } = useWriteContract();

  const [scanInput, setScanInput] = useState('');
  const [scannedAddresses, setScannedAddresses] = useState([]);
  const [hasScanned, setHasScanned] = useState(false);
  const [form, setForm] = useState({
    user: '',
    debtAsset: ASSETS[0].address,
    collateralAsset: ASSETS[1].address,
    debtAmount: '',
  });

  const debtAssetObj = ASSETS.find(a => a.address === form.debtAsset);
  const collateralAssetObj = ASSETS.find(a => a.address === form.collateralAsset);

  const { data: allowance, refetch: refetchAllowance } = useReadContract({
    address: form.debtAsset,
    abi: ERC20_ABI,
    functionName: 'allowance',
    args: [address, CONTRACTS.LENDING_POOL],
    query: { enabled: !!address },
  });

  // Use userBorrows mapping directly instead of getUserReserveData
  const { data: targetUserDebt } = useReadContract({
    address: CONTRACTS.LENDING_POOL,
    abi: LENDING_POOL_ABI,
    functionName: 'userBorrows',
    args: [form.user, form.debtAsset],
    query: { enabled: isAddress(form.user) },
  });

  const { data: targetAccount } = useReadContract({
    address: CONTRACTS.LENDING_POOL,
    abi: LENDING_POOL_ABI,
    functionName: 'getUserAccountData',
    args: [form.user],
    query: { enabled: isAddress(form.user) },
  });

  // getUserAccountData returns (totalCollateral, totalDebt, healthFactor)
  const targetHF = targetAccount?.[2];
  const targetHFNum = targetHF ? Number(targetHF) / 1e18 : Infinity;
  const isLiquidatable = targetHFNum < 1.0 && targetHFNum > 0;

  const parsedDebtAmount = form.debtAmount && !isNaN(Number(form.debtAmount)) && Number(form.debtAmount) > 0
    ? parseUnits(form.debtAmount, debtAssetObj?.decimals ?? 18)
    : 0n;

  const needsApproval = allowance !== undefined && parsedDebtAmount > 0n && allowance < parsedDebtAmount;

  const handleScan = () => {
    const addrs = scanInput.split(/[\n,\s]+/).map(a => a.trim()).filter(a => isAddress(a));
    setScannedAddresses(addrs);
    setHasScanned(true);
    if (addrs.length === 0) {
      addToast('No valid Ethereum addresses found', 'error');
    } else {
      addToast(`Scanning ${addrs.length} address${addrs.length > 1 ? 'es' : ''} on-chain...`, 'info');
    }
  };

  const handleApprove = async () => {
    try {
      addToast(`Approving ${debtAssetObj?.symbol}...`, 'pending');
      const hash = await writeContractAsync({
        address: form.debtAsset,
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

  const handleLiquidate = async () => {
    if (!isAddress(form.user) || !parsedDebtAmount) return;
    try {
      addToast('Executing liquidation...', 'pending');
      const hash = await writeContractAsync({
        address: CONTRACTS.LENDING_POOL,
        abi: LENDING_POOL_ABI,
        functionName: 'liquidationCall',
        args: [form.user, form.debtAsset, form.collateralAsset, parsedDebtAmount],
      });
      addToast(`Liquidation successful! Tx: ${hash.slice(0, 10)}...`, 'success');
      setForm(f => ({ ...f, user: '', debtAmount: '' }));
    } catch (e) {
      addToast(e.shortMessage || e.message || 'Liquidation failed', 'error');
    }
  };

  const set50Pct = () => {
    if (targetUserDebt) {
      const half = Number(targetUserDebt) / 2 / 10 ** (debtAssetObj?.decimals ?? 18);
      setForm(f => ({ ...f, debtAmount: half.toFixed(6) }));
    }
  };

  return (
    <div className="liquidate-page">
      <div className="page-header">
        <div className="hero-label">LIQUIDATION BOT</div>
        <h2 className="page-title">Liquidation Panel</h2>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: 8 }}>
          Scan addresses for undercollateralized positions. Earn a 5% bonus on collateral seized.
        </p>
      </div>

      <div className="liquidate-layout">
        <div className="card scanner-card">
          <div className="section-label" style={{ marginBottom: 10 }}>ADDRESS SCANNER</div>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 12 }}>
            Paste wallet addresses (comma, space, or newline separated). Each is checked live on-chain.
          </p>
          <textarea
            className="address-textarea"
            placeholder={'0xabc123...\n0xdef456...'}
            value={scanInput}
            onChange={e => setScanInput(e.target.value)}
            rows={5}
          />
          <button className="btn btn-primary" onClick={handleScan}
            style={{ marginTop: 10, width: '100%', justifyContent: 'center' }}>
            Scan On-Chain
          </button>

          {hasScanned && scannedAddresses.length > 0 && (
            <div className="scan-results">
              <div className="scan-results-header">
                <span>ADDRESS</span>
                <span>COLLATERAL</span>
                <span>DEBT</span>
                <span>H.F.</span>
                <span>STATUS</span>
              </div>
              {scannedAddresses.map(addr => (
                <LiveHealthRow
                  key={addr}
                  userAddr={addr}
                  onSelect={a => setForm(f => ({ ...f, user: a }))}
                />
              ))}
            </div>
          )}

          {hasScanned && scannedAddresses.length === 0 && (
            <div className="text-muted" style={{ fontSize: '0.8rem', marginTop: 10 }}>
              No valid Ethereum addresses found.
            </div>
          )}
        </div>

        <div className="card liq-form">
          <div className="section-label" style={{ marginBottom: 16 }}>EXECUTE LIQUIDATION</div>

          <div className="form-group">
            <label className="form-label">Target User Address</label>
            <input
              type="text"
              placeholder="0x... (paste or click a row above)"
              value={form.user}
              onChange={e => setForm(f => ({ ...f, user: e.target.value }))}
            />
            <TargetPreview userAddr={form.user} />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Debt Asset (you repay)</label>
              <select className="form-select" value={form.debtAsset}
                onChange={e => setForm(f => ({ ...f, debtAsset: e.target.value }))}>
                {ASSETS.map(a => <option key={a.address} value={a.address}>{a.symbol}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Collateral Asset (you receive)</label>
              <select className="form-select" value={form.collateralAsset}
                onChange={e => setForm(f => ({ ...f, collateralAsset: e.target.value }))}>
                {ASSETS.map(a => <option key={a.address} value={a.address}>{a.symbol}</option>)}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Debt Amount to Repay</label>
            <div className="amount-input-wrap">
              <input type="number" placeholder="0.00" value={form.debtAmount}
                onChange={e => setForm(f => ({ ...f, debtAmount: e.target.value }))}
                min="0" step="any" />
              <span className="input-symbol">{debtAssetObj?.symbol}</span>
            </div>
            {isAddress(form.user) && targetUserDebt > 0n && (
              <div className="input-balance">
                User's debt: {formatAmount(targetUserDebt)} {debtAssetObj?.symbol}
                <button className="max-btn" style={{ marginLeft: 8 }} onClick={set50Pct}>50%</button>
              </div>
            )}
          </div>

          <div className="liq-info-box">
            <div className="stat-row">
              <span className="stat-label">Liquidation Bonus</span>
              <span className="stat-value text-green">+5%</span>
            </div>
            <div className="stat-row">
              <span className="stat-label">You Repay</span>
              <span className="stat-value">{form.debtAmount || '0'} {debtAssetObj?.symbol}</span>
            </div>
            <div className="stat-row">
              <span className="stat-label">You Receive (est.)</span>
              <span className="stat-value text-green">
                ~{form.debtAmount ? (Number(form.debtAmount) * 1.05).toFixed(4) : '0'} {collateralAssetObj?.symbol}
              </span>
            </div>
          </div>

          {!isConnected ? (
            <div className="not-connected">Connect wallet to liquidate</div>
          ) : needsApproval ? (
            <button className="btn btn-primary btn-lg" onClick={handleApprove} disabled={isPending}>
              {isPending ? <span className="spinner" /> : null}
              Approve {debtAssetObj?.symbol}
            </button>
          ) : (
            <button className="btn btn-lg"
              style={{ background: 'var(--red)', color: 'var(--bg-0)' }}
              onClick={handleLiquidate}
              disabled={isPending || !isLiquidatable || !parsedDebtAmount || !isAddress(form.user)}>
              {isPending ? <span className="spinner" /> : '⚡'}
              Execute Liquidation
            </button>
          )}

          {isAddress(form.user) && !isLiquidatable && targetAccount && (
            <div className="text-muted" style={{ fontSize: '0.75rem', textAlign: 'center', marginTop: 8 }}>
              Health factor ≥ 1.0 — this position cannot be liquidated
            </div>
          )}
        </div>
      </div>

      <div className="card contracts-ref">
        <div className="section-label" style={{ marginBottom: 12 }}>DEPLOYED CONTRACTS</div>
        <div className="contracts-grid">
          {[
            { label: 'LendingPool', address: CONTRACTS.LENDING_POOL },
            { label: 'LiquidationBot', address: CONTRACTS.LIQUIDATION_BOT },
            { label: 'PriceOracle', address: CONTRACTS.PRICE_ORACLE },
            { label: 'USDC Mock', address: CONTRACTS.USDC },
            { label: 'WETH Mock', address: CONTRACTS.WETH },
          ].map(({ label, address: addr }) => (
            <div key={addr} className="contract-ref-item">
              <span className="contract-ref-label">{label}</span>
              <a href={`https://sepolia.etherscan.io/address/${addr}`}
                target="_blank" rel="noreferrer" className="contract-ref-addr mono">
                {addr.slice(0, 6)}...{addr.slice(-4)} ↗
              </a>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}