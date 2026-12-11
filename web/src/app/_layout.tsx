
import { Stack } from "expo-router";

import "../styles/responsive.css";

export default function RootLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: {
          backgroundColor: "#061426",
        },
      }}
    />
  );
}
