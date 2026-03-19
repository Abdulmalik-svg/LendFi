import { Link, useLocation } from 'react-router-dom';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { useAccount, useChainId } from 'wagmi';
import { SEPOLIA_CHAIN_ID } from '../lib/config';
import ThemeToggle from './ThemeToggle';
import './Navbar.css';

export default function Navbar() {
  const { pathname } = useLocation();
  const { isConnected } = useAccount();
  const chainId = useChainId();
  const wrongNetwork = isConnected && chainId !== SEPOLIA_CHAIN_ID;

  const links = [
    { to: '/', label: 'Dashboard' },
    { to: '/markets', label: 'Markets' },
    { to: '/portfolio', label: 'Portfolio' },
    { to: '/liquidate', label: 'Liquidate' },
    { to: '/faucet', label: '⛽ Faucet' },
  ];

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <div className="navbar-left">
          <Link to="/" className="navbar-logo">
            <span className="logo-icon">◈</span>
            <span className="logo-text">LENDFI</span>
          </Link>
          <div className="nav-links">
            {links.map(link => (
              <Link
                key={link.to}
                to={link.to}
                className={`nav-link ${pathname === link.to ? 'active' : ''}`}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
        <div className="navbar-right">
          {wrongNetwork && (
            <div className="network-warning">⚠ Wrong Network</div>
          )}
          <ThemeToggle />
          <ConnectButton
            showBalance={false}
            chainStatus="icon"
            accountStatus="address"
          />
        </div>
      </div>
    </nav>
  );
}