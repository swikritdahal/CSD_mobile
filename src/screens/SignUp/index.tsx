import React, { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { ChevronLeft } from "lucide-react-native";

import Button from "@/src/components/Button";
import { ApiError, getErrorMessage } from "@/src/services/api";
import { signUp } from "@/src/services/auth";
import { colors, fontFamilies, radius, spacing } from "@/src/theme";

type FieldName = "fullName" | "email" | "phone" | "password" | "confirmPassword";

type SignUpValues = Record<FieldName, string>;

type SignUpErrors = Partial<Record<FieldName, string>>;

const API_FIELDS: Partial<Record<FieldName, string>> = {
  fullName: "full_name",
  email: "email",
  phone: "phone_number",
  password: "password",
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

// Accepts 10-digit US numbers, optionally prefixed with country code 1,
// ignoring formatting characters like spaces, dashes, dots, and parentheses.
function isValidUSPhone(value: string) {
  if (!/^[\d\s().+-]+$/.test(value)) return false;
  const digits = value.replace(/\D/g, "");
  return digits.length === 10 || (digits.length === 11 && digits[0] === "1");
}

// The API only strips spaces and dashes, and needs the country code.
function toE164(value: string) {
  return `+1${value.replace(/\D/g, "").slice(-10)}`;
}

function getApiFieldErrors(error: unknown): SignUpErrors {
  const errors: SignUpErrors = {};
  if (!(error instanceof ApiError)) return errors;
  for (const [name, apiName] of Object.entries(API_FIELDS)) {
    const message = error.field(apiName);
    if (message) errors[name as FieldName] = message;
  }
  return errors;
}

function validate(values: SignUpValues): SignUpErrors {
  const errors: SignUpErrors = {};
  const fullName = values.fullName.trim();
  const email = values.email.trim();
  const phone = values.phone.trim();

  if (!fullName) {
    errors.fullName = "Name is required.";
  }

  if (!email) {
    errors.email = "Email is required.";
  } else if (!EMAIL_REGEX.test(email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!phone) {
    errors.phone = "Phone number is required.";
  } else if (!isValidUSPhone(phone)) {
    errors.phone = "Enter a valid 10-digit US phone number.";
  }

  if (!values.password) {
    errors.password = "Password is required.";
  } else if (values.password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = "Please confirm your password.";
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = "Passwords do not match.";
  }

  return errors;
}

interface FormFieldProps extends TextInputProps {
  label: string;
  error?: string;
  focused: boolean;
}

function FormField({ label, error, focused, ...inputProps }: FormFieldProps) {
  return (
    <View style={styles.fieldContainer}>
      <Text
        style={[
          styles.label,
          focused && styles.labelActive,
          !!error && styles.labelError,
        ]}
      >
        {label}
      </Text>
      <TextInput
        style={[
          styles.input,
          focused && styles.inputActive,
          !!error && styles.inputError,
        ]}
        placeholderTextColor={colors.text.tertiary}
        {...inputProps}
      />
      {!!error && <Text style={styles.errorText}>{error}</Text>}
    </View>
  );
}

export default function SignUp() {
  const [values, setValues] = useState<SignUpValues>({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [apiErrors, setApiErrors] = useState<SignUpErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [focusedField, setFocusedField] = useState<FieldName | null>(null);

  // Errors are only shown after the first submit attempt, then update live
  // as the user edits so each message clears once the field is fixed.
  const errors = submitted ? { ...apiErrors, ...validate(values) } : {};

  const fieldProps = (name: FieldName) => ({
    value: values[name],
    onChangeText: (text: string) => {
      setValues((prev) => ({ ...prev, [name]: text }));
      setApiErrors((prev) => ({ ...prev, [name]: undefined }));
    },
    onFocus: () => setFocusedField(name),
    onBlur: () => setFocusedField(null),
    focused: focusedField === name,
    error: errors[name],
  });

  const handleSignUp = async () => {
    setSubmitted(true);
    if (Object.keys(validate(values)).length > 0) return;

    setApiErrors({});
    setFormError(null);
    setSubmitting(true);
    try {
      await signUp({
        full_name: values.fullName.trim(),
        email: values.email.trim(),
        phone_number: toE164(values.phone),
        password: values.password,
      });
      router.dismissTo("/(tabs)");
    } catch (e) {
      const fieldErrors = getApiFieldErrors(e);
      if (Object.keys(fieldErrors).length > 0) setApiErrors(fieldErrors);
      else setFormError(getErrorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <ChevronLeft size={24} color={colors.text.primary} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.logoContainer}>
          <Text style={styles.logoText}>CSD</Text>
        </View>

        <View style={styles.formHeader}>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>
            Sign up to start diagnosing your car sounds.
          </Text>
        </View>

        <View style={styles.form}>
          <FormField
            label="Name"
            placeholder="Enter your full name"
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            {...fieldProps("fullName")}
          />

          <FormField
            label="Email"
            placeholder="Enter your email"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            textContentType="emailAddress"
            {...fieldProps("email")}
          />

          <FormField
            label="Phone"
            placeholder="Enter your mobile number (US)"
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            {...fieldProps("phone")}
          />

          <FormField
            label="Password"
            placeholder="Create a password"
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            {...fieldProps("password")}
          />

          <FormField
            label="Confirm Password"
            placeholder="Re-enter your password"
            secureTextEntry
            autoComplete="new-password"
            textContentType="newPassword"
            {...fieldProps("confirmPassword")}
          />
        </View>

        {!!formError && <Text style={styles.errorText}>{formError}</Text>}

        <Button title="Sign Up" onPress={handleSignUp} loading={submitting} />

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <Pressable onPress={() => router.push("/sign-in")}>
            <Text style={styles.footerLink}>Sign In</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surfaceSecondary,
  },

  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },

  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    alignItems: "center",
    justifyContent: "center",
  },

  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
    gap: spacing.lg,
  },

  logoContainer: {
    alignItems: "center",
    marginTop: spacing.lg,
  },

  logoText: {
    fontFamily: fontFamilies.bold,
    fontSize: 42,
    color: colors.primary,
    letterSpacing: 4,
  },

  formHeader: {
    gap: spacing.xs,
  },

  title: {
    fontFamily: fontFamilies.bold,
    fontSize: 28,
    color: colors.text.primary,
  },

  subtitle: {
    fontFamily: fontFamilies.regular,
    fontSize: 15,
    lineHeight: 22,
    color: colors.text.secondary,
  },

  form: {
    gap: spacing.md,
  },

  fieldContainer: {
    gap: spacing.xs,
  },

  label: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    color: colors.text.secondary,
  },

  labelActive: {
    color: colors.primary,
    fontFamily: fontFamilies.bold,
  },

  input: {
    fontFamily: fontFamilies.regular,
    fontSize: 15,
    color: colors.text.primary,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    height: 50,
  },

  inputActive: {
    borderColor: colors.primary,
    backgroundColor: `${colors.primary}06`,
  },

  labelError: {
    color: colors.error,
  },

  inputError: {
    borderColor: colors.error,
  },

  errorText: {
    fontFamily: fontFamilies.regular,
    fontSize: 12,
    color: colors.error,
  },

  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: spacing.sm,
  },

  footerText: {
    fontFamily: fontFamilies.regular,
    fontSize: 14,
    color: colors.text.secondary,
  },

  footerLink: {
    fontFamily: fontFamilies.bold,
    fontSize: 14,
    color: colors.primary,
  },
});
