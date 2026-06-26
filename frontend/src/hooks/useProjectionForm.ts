// =============================================================================
// src/hooks/useProjectionForm.ts — Custom Hook (Form + API Logic)
// =============================================================================
// ARCHITECTURE DECISION: The Custom Hook pattern.
//
// This hook owns ALL the logic for the projection feature:
//   - Form field state
//   - Client-side validation (mirrors backend Zod schema)
//   - API call lifecycle (loading, success, error)
//   - Result state
//
// The component (ProjectionForm) becomes purely presentational:
//   it renders based on what the hook provides and calls the hook's handlers.
//
// WHY NOT A STATE MANAGEMENT LIBRARY (Redux, Zustand)?
//   This is a single-feature form. The state is local to this page.
//   Global state managers shine for cross-component shared state (auth, cart).
//   A custom hook is the right tool when state belongs to ONE feature.
//
// WHY NOT react-hook-form?
//   For 6 fields, a purpose-built library adds more complexity than it removes.
//   A custom hook demonstrates understanding of the underlying mechanism.
//   In a form-heavy app (20+ fields, complex conditional logic), reach for RHF.
// =============================================================================

import { useState, type FormEvent } from 'react';
import { createProjection } from '../api/calculatorApi';
import type { FormErrors, FormValues, ProjectionResult } from '../types/index';

// ---------------------------------------------------------------------------
// Initial State
// ---------------------------------------------------------------------------
const INITIAL_FORM_VALUES: FormValues = {
  projectName: '',
  description: '',
  initialCapital: '',
  fixedCosts: '',
  variableCostPerUnit: '',
  pricePerUnit: '',
  projectedUnits: '',
};

// ---------------------------------------------------------------------------
// Validation Logic (pure function — easy to unit test)
// ---------------------------------------------------------------------------
// These rules deliberately mirror the backend Zod schema.
// Client-side validation is for UX (instant feedback), NOT for security.
// The backend ALWAYS re-validates — we never trust the frontend.
function validateForm(values: FormValues): FormErrors {
  const errors: FormErrors = {};

  if (!values.projectName.trim() || values.projectName.trim().length < 2) {
    errors.projectName = 'Project name must be at least 2 characters.';
  }

  const capital = parseFloat(values.initialCapital);
  if (!values.initialCapital || isNaN(capital) || capital <= 0) {
    errors.initialCapital = 'Must be a positive number.';
  }

  const fixed = parseFloat(values.fixedCosts);
  if (!values.fixedCosts || isNaN(fixed) || fixed < 0) {
    errors.fixedCosts = 'Must be zero or a positive number.';
  }

  const variable = parseFloat(values.variableCostPerUnit);
  if (!values.variableCostPerUnit || isNaN(variable) || variable < 0) {
    errors.variableCostPerUnit = 'Must be zero or a positive number.';
  }

  const price = parseFloat(values.pricePerUnit);
  if (!values.pricePerUnit || isNaN(price) || price <= 0) {
    errors.pricePerUnit = 'Must be a positive number.';
  }

  // Cross-field validation: catches negative contribution margin early
  if (!isNaN(price) && !isNaN(variable) && price <= variable) {
    errors.pricePerUnit = `Price ($${price}) must exceed variable cost ($${variable}) to be profitable.`;
  }

  if (values.projectedUnits) {
    const units = parseFloat(values.projectedUnits);
    if (isNaN(units) || units <= 0) {
      errors.projectedUnits = 'If provided, must be a positive number.';
    }
  }

  return errors;
}

// ---------------------------------------------------------------------------
// The Hook
// ---------------------------------------------------------------------------
export function useProjectionForm() {
  const [values, setValues] = useState<FormValues>(INITIAL_FORM_VALUES);
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Partial<Record<keyof FormValues, boolean>>>({});

  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<ProjectionResult | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  // --- Field change handler ---
  // On every keystroke, clear the error for that field so the user gets
  // immediate positive feedback as they correct their input.
  function handleChange(field: keyof FormValues, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  // --- Blur handler: validate the touched field on blur ---
  // This gives per-field error messages as the user tabs through the form,
  // rather than waiting until they hit submit.
  function handleBlur(field: keyof FormValues) {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const fieldErrors = validateForm(values);
    setErrors((prev) => ({ ...prev, [field]: fieldErrors[field] }));
  }

  // --- Submit handler ---
  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setApiError(null);

    // Mark all fields as touched so errors show on all fields, not just visited ones
    const allTouched = Object.keys(values).reduce(
      (acc, key) => ({ ...acc, [key]: true }),
      {} as Record<keyof FormValues, boolean>
    );
    setTouched(allTouched);

    // Run full validation
    const validationErrors = validateForm(values);
    setErrors(validationErrors);

    // Bail out if there are any validation errors
    if (Object.keys(validationErrors).length > 0) return;

    // --- Prepare payload ---
    // Convert string form values to numbers before sending
    const payload = {
      projectName: values.projectName.trim(),
      description: values.description.trim() || undefined,
      initialCapital: parseFloat(values.initialCapital),
      fixedCosts: parseFloat(values.fixedCosts),
      variableCostPerUnit: parseFloat(values.variableCostPerUnit),
      pricePerUnit: parseFloat(values.pricePerUnit),
      projectedUnits: values.projectedUnits ? parseFloat(values.projectedUnits) : undefined,
    };

    // --- API call ---
    setIsLoading(true);
    try {
      const data = await createProjection(payload);
      setResult(data);
      // Scroll the results into view on mobile
      setTimeout(() => {
        document.getElementById('results-panel')?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } catch (err) {
      const error = err as Error & { details?: Array<{ field: string; message: string }> };
      setApiError(error.message ?? 'An unexpected error occurred.');

      // If the backend returned field-level validation errors, map them back to the form
      if (error.details) {
        const fieldErrors: FormErrors = {};
        error.details.forEach(({ field, message }) => {
          if (field in values) {
            fieldErrors[field as keyof FormValues] = message;
          }
        });
        setErrors(fieldErrors);
      }
    } finally {
      setIsLoading(false);
    }
  }

  // --- Reset ---
  function resetForm() {
    setValues(INITIAL_FORM_VALUES);
    setErrors({});
    setTouched({});
    setResult(null);
    setApiError(null);
  }

  return {
    values,
    errors,
    touched,
    isLoading,
    result,
    apiError,
    handleChange,
    handleBlur,
    handleSubmit,
    resetForm,
  };
}
