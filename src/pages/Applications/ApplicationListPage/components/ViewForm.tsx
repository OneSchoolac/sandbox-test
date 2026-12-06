import Button from "@/components/common/Button";
import { FormField } from "@/components/common/Form/context";
import FormControl from "@/components/common/Form/FormControl";
import FormItem from "@/components/common/Form/FormItem";
import FormLabel from "@/components/common/Form/FormLabel";
import FormMessage from "@/components/common/Form/FormMessage";
import { zodResolver } from "@hookform/resolvers/zod";
import React from "react";
import { Form, useForm } from "react-hook-form";
import { z } from "zod";

// Define schema for form validation using Zod
const formSchema = z.object({
  name: z.string().min(2, {
    message: "Name must be at least 2 characters.",
  }),
  applied_at: z.string().min(1, {
    message: "Application date is required.",
  }),
  selected_class: z.string().min(1, {
    message: "Selected class is required.",
  }),
  payment_status: z.string().min(1, {
    message: "Payment status is required.",
  }),
  status: z.enum(["screened", "approved"], {
    message: "Status must be either 'screened' or 'approved'.",
  }),
  mobile_no: z.string().min(10, {
    message: "Mobile number must be at least 10 digits.",
  }),
});

// Type for the form values
export type ProfileFormValues = z.infer<typeof formSchema>;

// Props interface for passing default values into the form
interface ProfileFormProps {
  defaultValues: ProfileFormValues;
}

export const ProfileForm: React.FC<ProfileFormProps> = ({ defaultValues }) => {
  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues,
  });

  // Submit function to handle form submission
  function onSubmit(values: ProfileFormValues) {
    console.log("Submitted values:", values);
    // You could call an API here to update the data
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        {/* Name field */}
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <input {...field} className="w-full border rounded px-2 py-1" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Applied At field */}
        <FormField
          control={form.control}
          name="applied_at"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Applied At</FormLabel>
              <FormControl>
                <input
                  type="date"
                  {...field}
                  className="w-full border rounded px-2 py-1"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Selected Class field */}
        <FormField
          control={form.control}
          name="selected_class"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Selected Class</FormLabel>
              <FormControl>
                <select
                  {...field}
                  className="w-full border border-gray-300 rounded-md px-4 py-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-800 dark:text-white dark:border-gray-600 dark:focus:ring-primary-500"
                >
                  <option value="">Select Class</option>
                  {[...Array(10).keys()].map((i) => (
                    <option key={i} value={`Class ${i + 1}`}>
                      Class {i + 1}
                    </option>
                  ))}
                </select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Payment Status field */}
        <FormField
          control={form.control}
          name="payment_status"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Payment Status</FormLabel>
              <FormControl>
                <select
                  {...field}
                  className="w-full border border-gray-300 rounded-md px-4 py-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-800 dark:text-white dark:border-gray-600 dark:focus:ring-primary-500"
                >
                  <option value="">Select Payment Status</option>
                  <option value="Paid">Paid</option>
                  <option value="Unpaid">Unpaid</option>
                  <option value="Pending">Pending</option>
                </select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Status dropdown */}
        <FormField
          control={form.control}
          name="status"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Status</FormLabel>
              <FormControl>
                <select
                  {...field}
                  className="w-full border border-gray-300 rounded-md px-4 py-2 focus:ring-primary-500 focus:border-primary-500 dark:bg-gray-800 dark:text-white dark:border-gray-600 dark:focus:ring-primary-500"
                >
                  <option value="screened">Screened</option>
                  <option value="approved">Approved</option>
                </select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Mobile No field */}
        <FormField
          control={form.control}
          name="mobile_no"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Mobile No</FormLabel>
              <FormControl>
                <input {...field} className="w-full border rounded px-2 py-1" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Submit Button */}
        <Button variant="outline" type="submit">
          Save Changes
        </Button>
      </form>
    </Form>
  );
};
