import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import { sepolia } from 'wagmi/chains';

export const wagmiConfig = getDefaultConfig({
  appName: 'LendFi Protocol',
  projectId: '02ee9f7b88f11d13df420f6c58a37ac7',
  chains: [sepolia],
  ssr: false,
});