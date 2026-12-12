export interface Item {
  id: number;
  name: string;
  category: string;
  year: number;
  director: string;
  runtimeMinutes: number;
  description: string;
  posterUrl: string;
}

export const items: Item[] = [
  { id: 1, name: 'Inception', category: 'Sci-Fi', year: 2010, director: 'Christopher Nolan', runtimeMinutes: 148, description: 'A skilled thief enters layered dreams to attempt an unusually ambitious heist.', posterUrl: 'https://image.tmdb.org/t/p/w342/oYuLEt3zVCKq57qu2F8dT7NIa6f.jpg' },
  { id: 4, name: 'Interstellar', category: 'Sci-Fi', year: 2014, director: 'Christopher Nolan', runtimeMinutes: 169, description: 'A pilot joins a space mission to search for a future home for humanity.', posterUrl: 'https://image.tmdb.org/t/p/w342/gEU2QniE6E77NI6lCU6MxlNBvIx.jpg' },
  { id: 7, name: 'The Dark Knight', category: 'Action', year: 2008, director: 'Christopher Nolan', runtimeMinutes: 152, description: 'Batman faces a criminal mastermind who pushes Gotham into chaos.', posterUrl: 'https://image.tmdb.org/t/p/w342/qJ2tW6WMUDux911r6m7haRef0WH.jpg' },
  { id: 25, name: 'The Matrix', category: 'Sci-Fi', year: 1999, director: 'Lana and Lilly Wachowski', runtimeMinutes: 136, description: 'A programmer discovers that the world around him is an elaborate simulation.', posterUrl: 'https://image.tmdb.org/t/p/w342/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg' },
  { id: 37, name: 'Spider-Man: Into the Spider-Verse', category: 'Animation', year: 2018, director: 'Bob Persichetti, Peter Ramsey, and Rodney Rothman', runtimeMinutes: 116, description: 'A Brooklyn teenager meets other Spider-heroes from across the multiverse.', posterUrl: 'https://media.themoviedb.org/t/p/w300_and_h450_face/xRMZikjAHNFebD1FLRqgDZeGV4a.jpg' },
  { id: 43, name: 'Spirited Away', category: 'Animation', year: 2001, director: 'Hayao Miyazaki', runtimeMinutes: 125, description: 'A young girl enters a mysterious spirit world and works to free her parents.', posterUrl: 'https://image.tmdb.org/t/p/w342/39wmItIWsg5sZMyRUHLkWBcuVCM.jpg' },
  { id: 54, name: 'The Godfather', category: 'Drama', year: 1972, director: 'Francis Ford Coppola', runtimeMinutes: 175, description: 'The youngest son of a crime family is drawn into its struggle for power.', posterUrl: 'https://media.themoviedb.org/t/p/w300_and_h450_face/5HlLUsmsv60cZVTzVns9ICZD6zU.jpg' },
  { id: 58, name: 'The Shawshank Redemption', category: 'Drama', year: 1994, director: 'Frank Darabont', runtimeMinutes: 142, description: 'Two prisoners build a lasting friendship while holding on to hope.', posterUrl: 'https://image.tmdb.org/t/p/w342/9cqNxx0GxF0bflZmeSMuL5tnGzr.jpg' },
  { id: 63, name: 'Parasite', category: 'Thriller', year: 2019, director: 'Bong Joon Ho', runtimeMinutes: 132, description: 'A struggling family gradually becomes entangled with a wealthy household.', posterUrl: 'https://image.tmdb.org/t/p/w342/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg' },
  { id: 131, name: 'Pulp Fiction', category: 'Thriller', year: 1994, director: 'Quentin Tarantino', runtimeMinutes: 154, description: 'Interconnected stories follow criminals, a boxer, and a pair of small-time thieves.', posterUrl: 'https://image.tmdb.org/t/p/w342/d5iIlFn5s0ImszYzBPb8JPIfbXD.jpg' },
  { id: 135, name: 'Mad Max: Fury Road', category: 'Action', year: 2015, director: 'George Miller', runtimeMinutes: 120, description: 'Two fugitives race across a harsh wasteland while escaping a tyrant.', posterUrl: 'https://image.tmdb.org/t/p/w342/8tZYtuWezp8JbcsvHYO0O46tFbo.jpg' },
  { id: 150, name: 'Whiplash', category: 'Drama', year: 2014, director: 'Damien Chazelle', runtimeMinutes: 107, description: 'An ambitious young drummer and a demanding instructor push each other to extremes.', posterUrl: 'https://image.tmdb.org/t/p/w342/7fn624j5lj3xTme2SgiLCeuedmO.jpg' },
  { id: 152, name: 'The Grand Budapest Hotel', category: 'Drama', year: 2014, director: 'Wes Anderson', runtimeMinutes: 100, description: 'A hotel concierge and his protégé become caught up in a disputed inheritance.', posterUrl: 'https://image.tmdb.org/t/p/w342/eWdyYQreja6JGCzqHWXpWHDrrPo.jpg' },
];
