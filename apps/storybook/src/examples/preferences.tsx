import {
  Button,
  Checkbox,
  Group,
  PasswordInput,
  Select,
  Stack,
  Switch,
  Text,
  TextInput,
  Title,
} from "@aquarelle-ui/react";
import { useRef, useState } from "react";

export function Preferences({ signIn = false }: { signIn?: boolean }) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const password = useRef<HTMLInputElement>(null);
  const [passwordError, setPasswordError] = useState(false);
  const address = useRef<HTMLInputElement>(null);
  return (
    <form
      noValidate
      onChange={() => setMessage("")}
      onSubmit={(e) => {
        e.preventDefault();
        if (!address.current?.value || !address.current.validity.valid) {
          setError("Enter an email address, such as editor@example.org.");
          address.current?.focus();
          return;
        }
        setError("");
        if (signIn && !password.current?.value) {
          setPasswordError(true);
          password.current?.focus();
          return;
        }
        // Send the values to your server here.
        setMessage(signIn ? "Signed in." : "Preferences saved.");
      }}
    >
      <Stack>
        <Stack gap="xs">
          <Title order={1} size="h2">
            {signIn ? "Sign in to the archive" : "Weekly digest"}
          </Title>
          <Text c="text-muted">Fields marked * are required.</Text>
        </Stack>
        <TextInput
          required
          ref={address}
          type="email"
          label="Email address"
          autoComplete={signIn ? "username" : "email"}
          error={error || false}
          onChange={() => setError("")}
        />
        {signIn ? (
          <>
            <PasswordInput
              required
              ref={password}
              error={passwordError ? "Enter your password." : false}
              onChange={() => setPasswordError(false)}
              label="Password"
              autoComplete="current-password"
            />
            <Checkbox label="Remember this browser" />
          </>
        ) : (
          <>
            <Select
              allowDeselect={false}
              onChange={() => setMessage("")}
              label="Delivery day"
              defaultValue="Thursday"
              data={["Monday", "Thursday", "Saturday"]}
            />
            <Switch label="Include new photographs" defaultChecked />
          </>
        )}
        <Group>
          <Button type="submit">{signIn ? "Sign in" : "Save preferences"}</Button>
          <output>{message}</output>
        </Group>
      </Stack>
    </form>
  );
}
