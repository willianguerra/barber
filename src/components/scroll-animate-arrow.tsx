interface ScrollArrowProps {
  className?: string;
}

export const ScrollArrowToLeft = ({ className }: ScrollArrowProps) => {
  return (
    <div className={`absolute top-1/2 right-0 rotate-90 ${className}`}>
      <span className='border-primary animate-animate-arrow -m-[10px] block h-6 w-6 rotate-45 border-r-2 border-b-2'></span>
      <span className='border-primary animate-animate-arrow -delay-delay1 -m-[10px] block h-6 w-6 rotate-45 border-r-2 border-b-2'></span>
      <span className='border-primary animate-animate-arrow -delay-delay2 -m-[10px] block h-6 w-6 rotate-45 border-r-2 border-b-2'></span>
    </div>
  );
};

export const ScrollArrowToRight = ({ className }: ScrollArrowProps) => {
  return (
    <div className={`absolute top-1/2 right-0 -rotate-90 ${className}`}>
      <span className='border-primary animate-animate-arrow -m-[10px] block h-6 w-6 rotate-45 border-r-2 border-b-2'></span>
      <span className='border-primary animate-animate-arrow -delay-delay1 -m-[10px] block h-6 w-6 rotate-45 border-r-2 border-b-2'></span>
      <span className='border-primary animate-animate-arrow -delay-delay2 -m-[10px] block h-6 w-6 rotate-45 border-r-2 border-b-2'></span>
    </div>
  );
};
