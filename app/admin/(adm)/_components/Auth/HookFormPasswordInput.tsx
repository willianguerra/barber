
'use client';

import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { UseFormReturn } from 'react-hook-form';
import { Button } from '@/app/_components/ui/button';
import { Input } from '@/app/_components/ui/input';
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/app/_components/ui/form';

type HookFormPasswordInputProps = {
  form: UseFormReturn<any>;
};

export default function HookFormPasswordInput({
	form,
}: HookFormPasswordInputProps) {
	const [showPassword, setShowPassword] = useState<boolean>(false);

	return (
		<FormField
			control={form.control}
			name="password"
			render={({ field }) => (
				<FormItem>
					<div className="flex justify-between items-center">
						<FormLabel>Senha</FormLabel>
					</div>
					<FormControl>
						<div className="relative">
							<Input
								placeholder="Senha"
								type={`${showPassword ? 'text' : 'password'}`}
								{...field}
							/>
							<span className="absolute top-0 right-1">
								{showPassword ? (
									<Button
										type="button"
										size={'icon'}
										variant={'ghost'}
										className="rounded-full"
										onClick={() => setShowPassword(!showPassword)}
									>
										<Eye className="opacity-80" />
									</Button>
								) : (
									<Button
										type="button"
										size={'icon'}
										variant={'ghost'}
										className="rounded-full"
										onClick={() => setShowPassword(!showPassword)}
									>
										<EyeOff className="opacity-80" />
									</Button>
								)}
							</span>
						</div>
					</FormControl>
					<FormMessage />
				</FormItem>
			)}
		/>
	);
}