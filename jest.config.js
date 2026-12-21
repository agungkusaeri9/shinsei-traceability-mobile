module.exports = {
  preset: '@react-native/jest-preset',
  testTimeout: 20000,
  moduleNameMapper: {
    '^lucide-react-native$': '<rootDir>/__mocks__/lucide-react-native.js',
  },
  transformIgnorePatterns: [
    'node_modules/(?!(react-native|@react-native|@react-native-async-storage|@react-navigation|lucide-react-native|react-native-toast-message|react-native-image-picker)/)',
  ],
};




