import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/app/_components/ui/form';
import { Input } from '@/app/_components/ui/input';
import { UseFormReturn } from 'react-hook-form';

interface InputFormValidationsProps {
  form: UseFormReturn<any>,
  name: string
  placeholder: string,
  label: string;
}

export function InputFormValidations({ form, name, placeholder, label }: InputFormValidationsProps) {
	return (
		<FormField
			control={form.control}
			name={name}
			render={({ field }) => (
				<FormItem>
					<FormLabel>{label}</FormLabel>
					<FormControl>
						<Input placeholder={placeholder} {...field} />
					</FormControl>
					<FormMessage />
				</FormItem>
			)}
		/>
	);
}