'use client';
export const WelcomeForUser = () => {
  return (
    <div className='flex gap-2 text-xl font-bold'>
      <span className='font-normal'>Olá,</span>

      <h2>Faça seu Login!</h2>

      {/* {status === 'authenticated' && (
				<h2>{data?.user?.name?.split(' ')[0]}!</h2>
			)} */}
    </div>
  );
};
