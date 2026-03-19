import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import Markets from './pages/Markets';
import Portfolio from './pages/Portfolio';
import Footer from './components/Footer';
import Liquidate from './pages/Liquidate';
import Faucet from './pages/Faucet';

export default function App() {
  return (
    <div>
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/markets" element={<Markets />} />
          <Route path="/portfolio" element={<Portfolio />} />
          <Route path="/liquidate" element={<Liquidate />} />
          <Route path="/faucet" element={<Faucet />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}