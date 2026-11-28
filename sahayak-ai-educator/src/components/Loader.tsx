const Loader = ({ message = "Loading..." }: { message?: string }) => {
  return (
    <div
      className="flex flex-col items-center justify-center p-8 space-y-4"
      role="status"
      aria-live="polite"
    >
      <div className="relative w-16 h-16">
        <div className="absolute top-0 left-0 w-full h-full border-4 border-primary/20 rounded-full"></div>
        <div className="absolute top-0 left-0 w-full h-full border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>

      <p className="text-muted-foreground text-sm font-medium">
        {message}
      </p>
    </div>
  );
};

export default Loader;
