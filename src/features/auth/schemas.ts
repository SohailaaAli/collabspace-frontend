import { z } from 'zod';

const email = z.string().trim().pipe(z.email('Enter a valid email address.'));
const password = z.string().min(1, 'Enter your password.');

export const signInSchema = z.object({
  email,
  password,
  remember: z.boolean(),
});

export const signUpSchema = z
  .object({
    name: z.string().trim().min(1, 'Enter your full name.'),
    email,
    password: z.string().min(8, 'Use at least 8 characters.'),
    password_confirmation: z.string().min(1, 'Confirm your password.'),
    remember: z.boolean(),
  })
  .refine((value) => value.password === value.password_confirmation, {
    path: ['password_confirmation'],
    message: 'Passwords must match.',
  });

export type SignInValues = z.infer<typeof signInSchema>;
export type SignUpValues = z.infer<typeof signUpSchema>;

export const tokenResponseSchema = z.object({
  data: z.object({
    token: z
      .string()
      .min(1)
      .regex(/^[\x21-\x7e]+$/),
  }),
});

// Field validation envelopes are present in the collection's saved 422 examples.
export const fieldErrorsSchema = z.object({
  errors: z.record(z.string(), z.array(z.string().min(1))),
});
