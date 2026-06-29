import React from 'react';

interface YoutubePlayerProps {
  height?: number;
  videoId: string;
}

export const YoutubePlayer: React.FC<YoutubePlayerProps> = ({ height = 200, videoId }) => {
  return (
    <iframe
      width="100%"
      height={height}
      src={`https://www.youtube.com/embed/${videoId}?modestbranding=1&rel=0&iv_load_policy=3&color=white`}
      style={{ border: 'none', borderRadius: 12 }}
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
      allowFullScreen
    />
  );
};

export default YoutubePlayer;
