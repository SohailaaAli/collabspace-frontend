import { z } from 'zod';

const email = z.string().trim().pipe(z.email('invalidEmail'));
const password = z.string().min(1, 'passwordRequired');

export const signInSchema = z.object({
  email,
  password,
  remember: z.boolean(),
});

export const signUpSchema = z
  .object({
    name: z.string().trim().min(1, 'nameRequired'),
    email,
    password: z.string().min(8, 'passwordMin'),
    password_confirmation: z.string().min(1, 'confirmRequired'),
    remember: z.boolean(),
  })
  .refine((value) => value.password === value.password_confirmation, {
    path: ['password_confirmation'],
    message: 'passwordMatch',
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
