import * as Icons from 'lucide-react';

export const CategoryIcon = ({ name = 'Tag', className = 'w-5 h-5', color = undefined }) => {
  const IconComp = Icons[name] || Icons.Tag;
  return <IconComp className={className} style={color ? { color } : undefined} />;
};
