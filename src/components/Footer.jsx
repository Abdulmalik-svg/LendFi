import { Link } from 'react-router-dom';
import { CONTRACTS } from '../lib/config';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div className="footer-top">
          <div className="footer-brand">
            <div className="footer-logo">
              <span className="logo-icon">◈</span>
              <span className="logo-text">LENDFI</span>
            </div>
            <p className="footer-desc">
              A decentralized lending protocol built on Ethereum Sepolia testnet.
              Supply assets to earn yield, borrow against your collateral.
            </p>
            <div className="footer-badges">
              <span className="badge badge-green">39/39 Tests Passing</span>
              <span className="badge badge-accent">Sepolia Testnet</span>
              <span className="badge badge-muted">Open Source</span>
            </div>
          </div>

          <div className="footer-links-group">
            <div className="footer-col">
              <div className="footer-col-title">Protocol</div>
              <Link to="/" className="footer-link">Dashboard</Link>
              <Link to="/markets" className="footer-link">Markets</Link>
              <Link to="/portfolio" className="footer-link">Portfolio</Link>
              <Link to="/liquidate" className="footer-link">Liquidate</Link>
              <Link to="/faucet" className="footer-link">Faucet</Link>
            </div>

            <div className="footer-col">
              <div className="footer-col-title">Contracts</div>
              <a href={`https://sepolia.etherscan.io/address/${CONTRACTS.LENDING_POOL}`}
                target="_blank" rel="noreferrer" className="footer-link">
                LendingPool ↗
              </a>
              <a href={`https://sepolia.etherscan.io/address/${CONTRACTS.PRICE_ORACLE}`}
                target="_blank" rel="noreferrer" className="footer-link">
                PriceOracle ↗
              </a>
              <a href={`https://sepolia.etherscan.io/address/${CONTRACTS.LIQUIDATION_BOT}`}
                target="_blank" rel="noreferrer" className="footer-link">
                LiquidationBot ↗
              </a>
              <a href={`https://sepolia.etherscan.io/address/${CONTRACTS.USDC}`}
                target="_blank" rel="noreferrer" className="footer-link">
                USDC Mock ↗
              </a>
              <a href={`https://sepolia.etherscan.io/address/${CONTRACTS.WETH}`}
                target="_blank" rel="noreferrer" className="footer-link">
                WETH Mock ↗
              </a>
            </div>

            <div className="footer-col">
              <div className="footer-col-title">Resources</div>
              <a href="https://sepolia.etherscan.io" target="_blank"
                rel="noreferrer" className="footer-link">Etherscan ↗</a>
              <a href="https://sepoliafaucet.com" target="_blank"
                rel="noreferrer" className="footer-link">Sepolia Faucet ↗</a>
              <a href="https://docs.aave.com" target="_blank"
                rel="noreferrer" className="footer-link">Aave Docs ↗</a>
              <a href="https://docs.chain.link" target="_blank"
                rel="noreferrer" className="footer-link">Chainlink ↗</a>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <div className="footer-bottom-left">
            <span className="footer-copy">© 2026 LendFi Protocol. Built on Sepolia testnet.</span>
          </div>
          <div className="footer-bottom-right">
            <span className="footer-warning">
              ⚠ This is a testnet deployment. Do not use real funds.
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}