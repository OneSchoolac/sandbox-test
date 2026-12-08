import { CheckboxField } from "@/components/CheckboxField";
import { ChoiceCards, type ChoiceOption } from "@/components/ChoiceCards";
import Button from "@/components/common/Button";
import { FormField } from "@/components/common/Form/context";
import { Switch } from "@/components/common/Switch";
import { DialogShell } from "@/components/DialogShell";
import { FormSelectField } from "@/components/FormFields/FormSelectField";
import { FormTextareaField } from "@/components/FormFields/FormTextareaField";
import { FormTextField } from "@/components/FormFields/FormTextField";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  IconArrowRight,
  IconCheck,
  IconChevronLeft,
} from "@tabler/icons-react";
import { addDays, format } from "date-fns";
import { useId, useState } from "react";
import { FormProvider, useForm, type FieldPath } from "react-hook-form";
import { z } from "zod";
import { applyFieldErrors, reportError } from "@/api/errors";
import type { InstituteFeature } from "../../InstitutesPage/type";
import { planMeta } from "../plans";
import { featureMeta } from "../profiles";
import { useCreateInstitute } from "../store";
import type { DialogStateProps } from "./context";
import { Stepper } from "@/components/Stepper";
import { LogoDropzone, type Logo } from "./LogoFields";
import {
  divisionOptions,
  instituteDetailsShape,
  instituteTypeOptions,
  mobileSchema,
} from "./schemas";

const setupPlans = ["free", "basic", "standard", "premium"] as const;

// Features listed in 01.06; online admission starts on for every new institute.
const setupFeatures: InstituteFeature[] = [
  "results",
  "users",
  "notices",
  "studentDashboard",
  "guardianDashboard",
];

const addSchema = z.object({
  ...instituteDetailsShape,
  phone: mobileSchema,
  email: z.string().trim().email("Enter the institute’s email"),
  principal: z.string().trim().min(3, "Enter the principal’s name"),
  principalMobile: mobileSchema,
  adminName: z.string().trim().min(3, "Enter the admin’s name"),
  adminMobile: mobileSchema,
  adminEmail: z.string().trim().email("Enter the admin’s sign-in email"),
  sendCredentials: z.boolean(),
  plan: z.enum(setupPlans),
  trial: z.boolean(),
  features: z.array(z.string()),
  note: z.string().trim(),
});

type AddValues = z.infer<typeof addSchema>;

/** API field → form field, for server-side field errors (EIIN taken, …). */
const fieldMap = {
  principal_name: "principal",
  principal_phone: "principalMobile",
  "admin.name": "adminName",
  "admin.email": "adminEmail",
  "admin.phone": "adminMobile",
} as const;

const steps: {
  label: string;
  subtitle: string;
  fields: FieldPath<AddValues>[];
}[] = [
  {
    label: "Details",
    subtitle: "Institute details",
    fields: [
      "name",
      "eiin",
      "type",
      "division",
      "district",
      "address",
      "phone",
      "email",
    ],
  },
  {
    label: "Admin account",
    subtitle: "Principal and admin account",
    fields: [
      "principal",
      "principalMobile",
      "adminName",
      "adminMobile",
      "adminEmail",
    ],
  },
  { label: "Plan & features", subtitle: "Plan and features", fields: [] },
];

const planOptions: ChoiceOption<(typeof setupPlans)[number]>[] = setupPlans.map(
  (value) => ({
    value,
    title: planMeta[value].label,
    description: planMeta[value].summary,
  })
);

// Figma 01.04 – 01.06 · Add institute (3 steps).
export function AddInstituteDialog({ open, onOpenChange }: DialogStateProps) {
  const trialId = useId();
  const [step, setStep] = useState(0);
  const [logo, setLogo] = useState<Logo>();
  const createInstitute = useCreateInstitute();
  const billingStarts = format(addDays(new Date(), 14), "dd MMM yyyy");

  const form = useForm<AddValues>({
    resolver: zodResolver(addSchema),
    defaultValues: {
      name: "",
      eiin: "",
      type: "school",
      division: "",
      district: "",
      address: "",
      phone: "",
      email: "",
      principal: "",
      principalMobile: "",
      adminName: "",
      adminMobile: "",
      adminEmail: "",
      sendCredentials: true,
      plan: "standard",
      trial: true,
      features: setupFeatures,
      note: "",
    },
  });
  const plan = form.watch("plan");

  const next = async () => {
    if (await form.trigger(steps[step].fields, { shouldFocus: true })) {
      setStep((current) => current + 1);
    }
  };

  const create = (values: AddValues) => {
    createInstitute.mutate(
      {
        name: values.name,
        eiin: values.eiin,
        type: values.type,
        division: values.division,
        district: values.district,
        address: values.address,
        phone: values.phone,
        email: values.email,
        principal_name: values.principal,
        principal_phone: values.principalMobile,
        admin: {
          name: values.adminName,
          email: values.adminEmail,
          phone: values.adminMobile,
        },
        send_link: values.sendCredentials,
        plan: values.plan,
        trial: values.trial && values.plan !== "free",
        features: Object.fromEntries(
          setupFeatures.map((key) => [key, values.features.includes(key)])
        ),
        note: values.note || undefined,
        logo_file_id: logo?.fileId,
      },
      {
        onSuccess: () => onOpenChange(false),
        onError: (err) => {
          // Jump back to the first step that has a server-side field error.
          if (applyFieldErrors(form, err, fieldMap)) {
            const errored = Object.keys(form.formState.errors);
            const target = steps.findIndex((item) =>
              item.fields.some((name) => errored.includes(name))
            );
            if (target >= 0) setStep(target);
            return;
          }
          reportError(err);
        },
      }
    );
  };

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    if (step < steps.length - 1) {
      event.preventDefault();
      void next();
      return;
    }
    void form.handleSubmit(create)(event);
  };

  const isLast = step === steps.length - 1;

  return (
    <DialogShell
      open={open}
      onOpenChange={onOpenChange}
      size="xl"
      title="Add institute"
      description={`Step ${step + 1} of ${steps.length} · ${steps[step].subtitle}`}
      onSubmit={onSubmit}
      footer={
        <>
          {step > 0 && (
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="sm:mr-auto"
              onClick={() => setStep((current) => current - 1)}
            >
              <IconChevronLeft />
              Back
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="submit" size="lg" disabled={createInstitute.isPending}>
            {isLast ? (
              <>
                <IconCheck />
                {createInstitute.isPending ? "Creating…" : "Create institute"}
              </>
            ) : (
              <>
                Next: {steps[step + 1].label}
                <IconArrowRight />
              </>
            )}
          </Button>
        </>
      }
    >
      <FormProvider {...form}>
        <div className="grid gap-5">
          <Stepper steps={steps.map((item) => item.label)} current={step} />

          {step === 0 && (
            <>
              <FormTextField<AddValues>
                name="name"
                label="Institute name"
                placeholder="e.g. Rupsha Ideal School"
              />
              <div className="grid gap-5 sm:grid-cols-2">
                <FormTextField<AddValues>
                  name="eiin"
                  label="EIIN number"
                  maxLength={6}
                  placeholder="6-digit EIIN"
                  description="From the education board. Must be unique."
                />
                <FormSelectField<AddValues>
                  name="type"
                  label="Institute type"
                  options={instituteTypeOptions}
                />
                <FormSelectField<AddValues>
                  name="division"
                  label="Division"
                  placeholder="Choose division"
                  options={divisionOptions}
                />
                <FormTextField<AddValues>
                  name="district"
                  label="District"
                  placeholder="e.g. Khulna"
                />
              </div>
              <FormTextField<AddValues>
                name="address"
                label="Address"
                placeholder="Road, area, upazila"
              />
              <div className="grid gap-5 sm:grid-cols-2">
                <FormTextField<AddValues>
                  name="phone"
                  label="Institute phone"
                  type="tel"
                  prefix="+880"
                  placeholder="1XXX-XXXXXX"
                />
                <FormTextField<AddValues>
                  name="email"
                  label="Institute email"
                  type="email"
                  placeholder="info@school.edu.bd"
                />
              </div>
              <LogoDropzone value={logo?.url} onChange={setLogo} />
            </>
          )}

          {step === 1 && (
            <>
              <div className="grid gap-5 border-b pb-5 sm:grid-cols-2">
                <FormTextField<AddValues>
                  name="principal"
                  label="Principal’s name"
                  placeholder="Full name"
                />
                <FormTextField<AddValues>
                  name="principalMobile"
                  label="Principal’s mobile"
                  type="tel"
                  prefix="+880"
                  placeholder="1XXX-XXXXXX"
                />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <FormTextField<AddValues>
                  name="adminName"
                  label="Admin’s name"
                  placeholder="Who will run OneSchool day to day"
                />
                <FormTextField<AddValues>
                  name="adminMobile"
                  label="Admin’s mobile"
                  type="tel"
                  prefix="+880"
                  placeholder="1XXX-XXXXXX"
                />
              </div>
              <FormTextField<AddValues>
                name="adminEmail"
                label="Admin’s sign-in email"
                type="email"
                placeholder="admin@school.edu.bd"
                description="The admin signs in with this email. Each email can belong to one account only."
              />
              <FormField
                control={form.control}
                name="sendCredentials"
                render={({ field }) => (
                  <CheckboxField
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    label="Send the sign-in link by SMS and email"
                    description="The admin gets a link to set their password. The link works for 24 hours; you can resend it from the Users tab."
                  />
                )}
              />
            </>
          )}

          {step === 2 && (
            <>
              <FormField
                control={form.control}
                name="plan"
                render={({ field }) => (
                  <ChoiceCards
                    aria-label="Plan"
                    value={field.value}
                    onValueChange={field.onChange}
                    options={planOptions}
                    indicator
                    className="grid-cols-2 lg:grid-cols-4"
                  />
                )}
              />
              <FormField
                control={form.control}
                name="trial"
                render={({ field }) => (
                  <div className="flex items-center gap-4 rounded-lg border p-4">
                    <label htmlFor={trialId} className="grid flex-1 gap-0.5">
                      <span className="text-sm font-semibold">
                        Start with a 14-day free trial
                      </span>
                      <span className="text-muted-foreground text-xs">
                        {plan === "free"
                          ? "The Free plan has no billing."
                          : `Billing starts on ${billingStarts} if they continue.`}
                      </span>
                    </label>
                    <Switch
                      id={trialId}
                      checked={field.value && plan !== "free"}
                      disabled={plan === "free"}
                      onCheckedChange={field.onChange}
                    />
                  </div>
                )}
              />
              <FormField
                control={form.control}
                name="features"
                render={({ field }) => {
                  const value = field.value;
                  const all = value.length === setupFeatures.length;
                  return (
                    <div className="grid gap-3">
                      <span className="text-sm font-semibold">
                        Features switched on
                      </span>
                      <CheckboxField
                        checked={all}
                        onCheckedChange={(on) =>
                          field.onChange(on ? setupFeatures : [])
                        }
                        label="All features"
                      />
                      <div className="grid gap-3 sm:grid-cols-2">
                        {setupFeatures.map((key) => (
                          <CheckboxField
                            key={key}
                            checked={value.includes(key)}
                            onCheckedChange={(on) =>
                              field.onChange(
                                on
                                  ? [...value, key]
                                  : value.filter((item) => item !== key)
                              )
                            }
                            label={featureMeta[key].label}
                          />
                        ))}
                      </div>
                    </div>
                  );
                }}
              />
              <FormTextareaField<AddValues>
                name="note"
                label="Internal note"
                description="Visible to Product Owner team only. Not shown to the institute."
              />
            </>
          )}
        </div>
      </FormProvider>
    </DialogShell>
  );
}
