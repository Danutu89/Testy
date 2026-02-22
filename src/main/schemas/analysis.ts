import { z } from 'zod'

export const RouteSchema = z.object({
  path: z.string().describe('URL path or route pattern'),
  component: z.string().describe('Component or page name'),
  description: z.string().describe('What this route does'),
  requiresAuth: z.boolean().describe('Whether authentication is required')
})

export const UserFlowSchema = z.object({
  name: z.string().describe('Name of the user flow'),
  description: z.string().describe('What the user accomplishes'),
  steps: z.array(z.string()).describe('Ordered steps in this flow'),
  involvedRoutes: z.array(z.string()).describe('Routes used in this flow')
})

export const FormFieldSchema = z.object({
  name: z.string().describe('Field name or label'),
  type: z.string().describe('Input type (text, email, password, select, etc.)'),
  required: z.boolean().describe('Whether the field is required'),
  validation: z.array(z.string()).describe('Validation rules applied')
})

export const FormSchema = z.object({
  name: z.string().describe('Form name or purpose'),
  fields: z.array(FormFieldSchema),
  submitAction: z.string().describe('What happens on form submission')
})

export const ApiEndpointSchema = z.object({
  method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']),
  path: z.string().describe('API endpoint path'),
  description: z.string().describe('What this endpoint does')
})

export const AppAnalysisSchema = z.object({
  appName: z.string().describe('Name of the application'),
  appType: z.string().describe('Type of app (SPA, SSR, static, etc.)'),
  techStack: z.array(z.string()).describe('Technologies and frameworks used'),
  routes: z.array(RouteSchema).describe('Application routes'),
  userFlows: z.array(UserFlowSchema).describe('Key user interaction flows'),
  forms: z.array(FormSchema).describe('Forms in the application'),
  apiEndpoints: z.array(ApiEndpointSchema).describe('API endpoints')
})

export type AppAnalysis = z.infer<typeof AppAnalysisSchema>
export type Route = z.infer<typeof RouteSchema>
export type UserFlow = z.infer<typeof UserFlowSchema>
export type Form = z.infer<typeof FormSchema>
export type ApiEndpoint = z.infer<typeof ApiEndpointSchema>
